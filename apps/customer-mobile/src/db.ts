import * as SecureStore from 'expo-secure-store';
import { AppState, Platform } from 'react-native';
import { chunkedStorage, createDemoDatabase, createRabitClient } from '@rabit/api-client';
import { backend, isDemo } from './config';

const native = Platform.OS !== 'web';

/** La sesión se guarda cifrada en el celular; en la vista previa web usa el navegador. */
export const db = isDemo
  ? createDemoDatabase()
  : backend
    ? createRabitClient(backend.url, backend.publishableKey, {
        auth: {
          ...(native ? { storage: chunkedStorage(SecureStore) } : {}),
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
        },
      })
    : null;

// En segundo plano el sistema congela los temporizadores: se renueva solo con la app abierta.
if (db && native) {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void db.auth.startAutoRefresh();
    else void db.auth.stopAutoRefresh();
  });
}
