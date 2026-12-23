import { createClient, type SupabaseClient, type SupabaseClientOptions } from '@supabase/supabase-js';
import type { Database } from '@rabit/types/database';
import type { OrderStatus } from '@rabit/types';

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
