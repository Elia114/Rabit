import { createRabitClient } from '@rabit/api-client';
import { backend } from './config';

/** La sesión persistente con almacenamiento seguro llega con la autenticación (fase 1). */
export const db = backend
  ? createRabitClient(backend.url, backend.publishableKey, { auth: { persistSession: false } })
  : null;
