'use client';

import {
  createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode,
} from 'react';
import { errorMessage, type RabitDatabase } from '@rabit/api-client';
import { emailCode, fieldErrors, passwordSchema, signUpSchema } from '@rabit/validation';

export type AuthStep = 'signIn' | 'signUp' | 'verify' | 'forgot' | 'reset';
export type AuthUser = { id: string; email: string };
export type AuthField = 'fullName' | 'email' | 'phone' | 'password' | 'code';
export type AuthMessage = { text: string; tone: 'info' | 'danger' };
export type AuthValues = Record<AuthField, string>;

/** Lógica común del ingreso; cada plataforma dibuja su propio formulario. */
export const AUTH_STEPS: Record<
  AuthStep,
  { title: string; hint: string; submit: string; fields: AuthField[] }
> = {
  signIn: { title: 'Ingresa a tu cuenta', hint: '', submit: 'Ingresar', fields: ['email', 'password'] },
  signUp: {
    title: 'Crea tu cuenta',
    hint: '',
    submit: 'Crear cuenta',
    fields: ['fullName', 'email', 'phone', 'password'],
  },
  verify: {
    title: 'Confirma tu correo',
    hint: 'Te enviamos un código de 6 dígitos.',
    submit: 'Confirmar',
    fields: ['code'],
  },
  forgot: {
    title: 'Recupera tu contraseña',
    hint: 'Te enviaremos un código a tu correo.',
    submit: 'Enviar código',
    fields: ['email'],
  },
  reset: {
    title: 'Elige una nueva contraseña',
    hint: 'Si el correo tiene una cuenta, recibirás un código de 6 dígitos.',
    submit: 'Cambiar contraseña',
    fields: ['code', 'password'],
  },
};

export const AUTH_LABELS: AuthValues = {
  fullName: 'Nombre completo',
  email: 'Correo electrónico',
  phone: 'Celular',
  password: 'Contraseña',
  code: 'Código',
};

type AuthContext = {
  db: RabitDatabase;
  /** false mientras se recupera la sesión guardada. */
  ready: boolean;
  user: AuthUser | null;
  step: AuthStep;
  values: AuthValues;
  errors: Record<string, string>;
  message: AuthMessage | null;
  busy: boolean;
  setStep(step: AuthStep): void;
  setValue(field: AuthField, value: string): void;
  submit(): Promise<void>;
  resend(): Promise<void>;
  signOut(): Promise<void>;
};

const Context = createContext<AuthContext | null>(null);
const EMPTY: AuthValues = { fullName: '', email: '', phone: '', password: '', code: '' };

export function useAuth(): AuthContext {
  const value = useContext(Context);
  if (!value) throw new Error('useAuth necesita AuthProvider');
  return value;
}

export function AuthProvider({ db, children }: { db: RabitDatabase; children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [step, changeStep] = useState<AuthStep>('signIn');
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<AuthMessage | null>(null);
  const [busy, setBusy] = useState(false);
  // El código de recuperación abre una sesión antes de guardar la nueva contraseña.
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_event, session) => {
      setUser((current) => {
        const next = session?.user;
        if (!next) return null;
        const email = next.email ?? '';
        return current?.id === next.id && current.email === email ? current : { id: next.id, email };
      });
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, [db]);

  // Una cuenta suspendida conserva su contraseña, pero no debe entrar.
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let active = true;
    void db.from('users').select('status').eq('id', userId).maybeSingle().then(({ data, error }) => {
      if (!active || error || data?.status === 'active') return;
      setMessage({ text: 'Tu cuenta no está activa. Escribe a soporte.', tone: 'danger' });
      void db.auth.signOut({ scope: 'local' });
    });
    return () => {
      active = false;
    };
  }, [db, userId]);

  const setStep = useCallback((next: AuthStep) => {
    changeStep(next);
    setErrors({});
    setMessage(null);
    setValues((current) => ({ ...current, password: '', code: '' }));
  }, []);

  const setValue = useCallback((field: AuthField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
  }, []);

  const run = useCallback(async (action: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (error) {
      setMessage({ text: errorMessage(error), tone: 'danger' });
    } finally {
      setBusy(false);
    }
  }, []);

  const value = useMemo<AuthContext>(() => {
    const email = values.email.trim().toLowerCase();

    const validate = (): Record<string, string> => {
      if (step === 'signUp') {
        const result = signUpSchema.safeParse({ ...values, email });
        return result.success ? {} : fieldErrors(result.error);
      }
      const found: Record<string, string> = {};
      const fields = AUTH_STEPS[step].fields;
      if (fields.includes('email') && !signUpSchema.shape.email.safeParse(email).success) {
        found.email = 'Ingresa un correo válido';
      }
      if (step === 'signIn' && !values.password) found.password = 'Ingresa tu contraseña';
      if (step === 'reset') {
        const password = passwordSchema.safeParse(values.password);
        if (!password.success) found.password = password.error.issues[0]?.message ?? '';
      }
      if (fields.includes('code') && !emailCode.safeParse(values.code).success) {
        found.code = 'El código tiene 6 dígitos';
      }
      return found;
    };

    const actions: Record<AuthStep, () => Promise<void>> = {
      async signIn() {
        const { error } = await db.auth.signInWithPassword({ email, password: values.password });
        if (error?.code === 'email_not_confirmed') {
          setStep('verify');
          await db.auth.resend({ type: 'signup', email });
          return;
        }
        if (error) throw error;
      },
      async signUp() {
        const input = signUpSchema.parse({ ...values, email });
        const { error } = await db.auth.signUp({
          email,
          password: input.password,
          options: { data: { full_name: input.fullName, contact_phone: input.phone } },
        });
        if (error) throw error;
        setStep('verify');
      },
      async verify() {
        const { error } = await db.auth.verifyOtp({ email, token: values.code.trim(), type: 'email' });
        if (error) throw error;
      },
      async forgot() {
        const { error } = await db.auth.resetPasswordForEmail(email);
        if (error) throw error;
        setStep('reset');
      },
      async reset() {
        setResetting(true);
        try {
          const verified = await db.auth.verifyOtp({
            email, token: values.code.trim(), type: 'recovery',
          });
          if (verified.error) throw verified.error;
          const { error } = await db.auth.updateUser({ password: values.password });
          // same_password: ya entró con un código válido y su contraseña sirve.
          if (error && error.code !== 'same_password') {
            await db.auth.signOut({ scope: 'local' });
            changeStep('forgot');
            throw error;
          }
        } finally {
          setResetting(false);
        }
      },
    };

    return {
      db,
      ready,
      user: resetting ? null : user,
      step,
      values,
      errors,
      message,
      busy,
      setStep,
      setValue,
      async submit() {
        const found = validate();
        setErrors(found);
        if (Object.keys(found).length > 0) return;
        await run(actions[step]);
      },
      resend: () =>
        run(async () => {
          const { error } =
            step === 'reset'
              ? await db.auth.resetPasswordForEmail(email)
              : await db.auth.resend({ type: 'signup', email });
          if (error) throw error;
          setMessage({ text: 'Te enviamos un código nuevo.', tone: 'info' });
        }),
      async signOut() {
        await db.auth.signOut({ scope: 'local' });
        setValues(EMPTY);
        setStep('signIn');
      },
    };
  }, [db, ready, user, step, values, errors, message, busy, resetting, run, setStep, setValue]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}
