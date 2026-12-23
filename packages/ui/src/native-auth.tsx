import { View, type TextInputProps } from 'react-native';
import { AUTH_LABELS, AUTH_STEPS, useAuth, type AuthField } from './auth';
import { Button, Field, LinkButton, Notice } from './native';
import { space } from './tokens';

const INPUTS: Record<AuthField, TextInputProps> = {
  fullName: { autoComplete: 'name', autoCapitalize: 'words' },
  email: { autoComplete: 'email', keyboardType: 'email-address', autoCapitalize: 'none' },
  phone: { autoComplete: 'tel', keyboardType: 'phone-pad', placeholder: '987 654 321' },
  password: { secureTextEntry: true, autoCapitalize: 'none' },
  code: { keyboardType: 'number-pad', autoComplete: 'one-time-code', maxLength: 6 },
};

/** Formulario de ingreso, registro, verificación y recuperación. */
export function AuthForm() {
  const auth = useAuth();
  const { hint, submit, fields } = AUTH_STEPS[auth.step];
  return (
    <View style={{ gap: space.md }}>
      {hint !== '' && <Notice text={hint} />}
      {fields.map((field) => (
        <Field
          key={field}
          label={AUTH_LABELS[field]}
          value={auth.values[field]}
          onChangeText={(value) => auth.setValue(field, value)}
          error={auth.errors[field]}
          {...INPUTS[field]}
        />
      ))}
      {auth.message !== null && <Notice text={auth.message.text} tone={auth.message.tone} />}
      <Button label={submit} onPress={auth.submit} disabled={auth.busy} />
      {(auth.step === 'verify' || auth.step === 'reset') && (
        <LinkButton label="Enviar otro código" onPress={auth.resend} />
      )}
      {auth.step === 'signIn' ? (
        <>
          <LinkButton label="Crear una cuenta" onPress={() => auth.setStep('signUp')} />
          <LinkButton label="Olvidé mi contraseña" onPress={() => auth.setStep('forgot')} />
        </>
      ) : (
        <LinkButton label="Ya tengo una cuenta" onPress={() => auth.setStep('signIn')} />
      )}
    </View>
  );
}
