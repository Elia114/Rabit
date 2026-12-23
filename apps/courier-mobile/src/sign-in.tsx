import type { ReactNode } from 'react';
import { ActivityIndicator } from 'react-native';
import { colors } from '@rabit/ui';
import { AUTH_STEPS, useAuth } from '@rabit/ui/auth';
import { AuthForm } from '@rabit/ui/native-auth';
import { Screen } from './screen';

/** Toda la app de reparto necesita una cuenta. */
export function SignInGate({ children }: { children: ReactNode }) {
  const { ready, user, step } = useAuth();
  if (user) return children;
  return (
    <Screen title={ready ? AUTH_STEPS[step].title : 'RABIT Repartidor'}>
      {ready ? <AuthForm /> : <ActivityIndicator color={colors.primary} size="large" />}
    </Screen>
  );
}
