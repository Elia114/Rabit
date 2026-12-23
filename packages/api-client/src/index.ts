import { createClient, type SupabaseClient, type SupabaseClientOptions } from '@supabase/supabase-js';
import type { Database } from '@rabit/types/database';
import type { OrderStatus } from '@rabit/types';

export * from './demo';
export * from './storage';

export type RabitDatabase = SupabaseClient<Database>;
export type DeliveryResult = 'delivered' | 'invalid_code' | 'locked';

export class RabitApiError extends Error {
  override name = 'RabitApiError';
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
  }
}

/** Solo admite la clave pública. La clave secreta nunca debe llegar a una app. */
export function createRabitClient(
  url: string,
  publishableKey: string,
  options?: SupabaseClientOptions<'public'>,
): RabitDatabase {
  if (publishableKey.startsWith('sb_secret_')) {
    throw new Error('No uses la clave secreta de Supabase en una aplicación cliente');
  }
  return createClient<Database>(url, publishableKey, options);
}

export async function transitionOrder(
  db: RabitDatabase,
  orderId: string,
  to: OrderStatus,
  reason?: string,
) {
  const { data, error } = await db.rpc('transition_order', {
    p_order_id: orderId,
    p_to: to,
    ...(reason === undefined ? {} : { p_reason: reason }),
  });
  if (error) throw new RabitApiError(error.message, error.code);
  return data;
}

export async function confirmDelivery(
  db: RabitDatabase,
  orderId: string,
  code: string,
): Promise<DeliveryResult> {
  const { data, error } = await db.rpc('confirm_delivery', { p_order_id: orderId, p_code: code });
  if (error) throw new RabitApiError(error.message, error.code);
  return data as DeliveryResult;
}

const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: 'El correo o la contraseña no coinciden',
  email_not_confirmed: 'Confirma tu correo para continuar',
  otp_expired: 'El código no es válido o ya venció',
  weak_password: 'Elige una contraseña más segura',
  same_password: 'La nueva contraseña debe ser distinta de la anterior',
  over_email_send_rate_limit: 'Espera un momento antes de pedir otro correo',
  over_request_rate_limit: 'Demasiados intentos. Espera unos minutos',
  user_banned: 'Esta cuenta está bloqueada',
};

/** Mensaje en español apto para mostrar. Los errores PTxxx ya vienen redactados por RABIT. */
export function errorMessage(error: unknown): string {
  const { code, message, name } = (error ?? {}) as Partial<Record<'code' | 'message' | 'name', string>>;
  if (code && AUTH_MESSAGES[code]) return AUTH_MESSAGES[code];
  if (code?.startsWith('PT') && message) return message;
  if (name === 'AuthRetryableFetchError' || /fetch|network/i.test(message ?? '')) {
    return 'No hay conexión con RABIT. Revisa tu internet';
  }
  return 'Algo salió mal. Inténtalo otra vez';
}

export type DocumentFile = { body: ArrayBuffer | Blob; contentType: string };

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'application/pdf': 'pdf',
};

/** Sube un documento al almacén privado y lo envía a revisión. */
export async function submitDocument(
  db: RabitDatabase,
  target: { kind: 'courier' | 'merchant'; ownerId: string },
  documentKind: string,
  file: DocumentFile,
): Promise<void> {
  const extension = EXTENSIONS[file.contentType];
  if (!extension) throw new RabitApiError('Usa una imagen JPG o PNG, o un PDF', 'PT422');
  const path = `${target.ownerId}/${documentKind}-${Date.now()}.${extension}`;
  const upload = await db.storage
    .from('documents')
    .upload(path, file.body, { contentType: file.contentType });
  if (upload.error) throw upload.error;
  const { error } =
    target.kind === 'courier'
      ? await db.rpc('submit_courier_document', { p_kind: documentKind, p_path: path })
      : await db.rpc('submit_merchant_document', {
          p_merchant_id: target.ownerId,
          p_kind: documentKind,
          p_path: path,
        });
  if (error) throw error;
}

/** Dirección pública de una foto o logotipo. */
export function mediaUrl(db: RabitDatabase, path: string): string {
  return db.storage.from('public-media').getPublicUrl(path).data.publicUrl;
}

/**
 * Sube una imagen pública, guarda su ruta con `save` y recién entonces borra la anterior.
 * Si no se puede guardar, elimina la imagen nueva para no dejarla huérfana.
 */
export async function replaceImage(
  db: RabitDatabase,
  target: { ownerId: string; name: string; previous: string | null },
  file: DocumentFile,
  save: (path: string) => PromiseLike<{ error: unknown }>,
): Promise<string> {
  const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[
    file.contentType
  ];
  if (!extension) throw new RabitApiError('Usa una imagen JPG, PNG o WebP', 'PT422');
  const bucket = db.storage.from('public-media');
  const path = `${target.ownerId}/${target.name}-${Date.now()}.${extension}`;
  const upload = await bucket.upload(path, file.body, { contentType: file.contentType });
  if (upload.error) throw upload.error;
  const { error } = await save(path);
  if (error) {
    await bucket.remove([path]);
    throw error;
  }
  if (target.previous) await bucket.remove([target.previous]);
  return path;
}
