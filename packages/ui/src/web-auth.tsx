'use client';

import type { ComponentProps, FormEvent, ReactNode } from 'react';
import type { RabitDatabase } from '@rabit/api-client';
import { AUTH_LABELS, AUTH_STEPS, AuthProvider, useAuth, type AuthField } from './auth';
import { Button, EmptyState, LinkButton, Notice, TextField } from './web';

function AuthForm({ allowSignUp }: { allowSignUp: boolean }) {
  const auth = useAuth();
  const { title, hint, submit, fields } = AUTH_STEPS[auth.step];
  const inputs: Record<AuthField, ComponentProps<'input'>> = {
    fullName: { autoComplete: 'name' },
    email: { type: 'email', autoComplete: 'email' },
    phone: { type: 'tel', autoComplete: 'tel', placeholder: '987 654 321' },
    password: {
      type: 'password',
      autoComplete: auth.step === 'signIn' ? 'current-password' : 'new-password',
    },
    code: { inputMode: 'numeric', autoComplete: 'one-time-code', maxLength: 6 },
  };
  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void auth.submit();
  }
  return (
    <form noValidate onSubmit={onSubmit} className="mx-auto max-w-md space-y-4">
      <h2 className="text-xl font-bold">{title}</h2>
      {hint && <Notice text={hint} />}
      {fields.map((field) => (
        <TextField
          key={field}
          label={AUTH_LABELS[field]}
          value={auth.values[field]}
          onChange={(event) => auth.setValue(field, event.target.value)}
          error={auth.errors[field]}
          {...inputs[field]}
        />
      ))}
      {auth.message && <Notice {...auth.message} />}
      <Button type="submit" disabled={auth.busy} className="w-full">
        {submit}
      </Button>
      <div className="flex flex-wrap justify-center gap-2">
        {(auth.step === 'verify' || auth.step === 'reset') && (
          <LinkButton onClick={() => void auth.resend()}>Enviar otro código</LinkButton>
        )}
        {auth.step === 'signIn' ? (
          <>
            {allowSignUp && (
              <LinkButton onClick={() => auth.setStep('signUp')}>Crear una cuenta</LinkButton>
            )}
            <LinkButton onClick={() => auth.setStep('forgot')}>Olvidé mi contraseña</LinkButton>
          </>
        ) : (
          <LinkButton onClick={() => auth.setStep('signIn')}>Ya tengo una cuenta</LinkButton>
        )}
      </div>
    </form>
  );
}

function Gate({ allowSignUp, children }: { allowSignUp: boolean; children: ReactNode }) {
  const { ready, user, signOut } = useAuth();
  if (!ready) return <p role="status">Cargando…</p>;
  if (!user) return <AuthForm allowSignUp={allowSignUp} />;
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted">{user.email}</p>
        <LinkButton onClick={() => void signOut()}>Cerrar sesión</LinkButton>
      </div>
      {children}
    </>
  );
}

/** Muestra el contenido solo a quien inició sesión. Los permisos reales los aplica la base. */
export function SignedIn(props: {
  db: RabitDatabase | null;
  allowSignUp?: boolean;
  children: ReactNode;
}) {
  if (!props.db) {
    return (
      <EmptyState
        title="Falta conectar el servidor"
        message="Define las variables NEXT_PUBLIC_SUPABASE_* de .env.example."
      />
    );
  }
  return (
    <AuthProvider db={props.db}>
      <Gate allowSignUp={props.allowSignUp ?? false}>{props.children}</Gate>
    </AuthProvider>
  );
}
