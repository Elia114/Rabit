export const ORDER_STATUSES = [
  'pending_confirmation',
  'confirmed',
  'preparing',
  'ready_for_pickup',
  'courier_assigned',
  'courier_at_store',
  'picked_up',
  'on_the_way',
  'delivered',
  'cancelled',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ['pending', 'authorized', 'paid', 'failed', 'refunded'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = ['cash', 'card', 'yape', 'plin', 'transfer'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_confirmation: 'Pendiente de confirmación',
  confirmed: 'Confirmado',
  preparing: 'En preparación',
  ready_for_pickup: 'Listo para recoger',
  courier_assigned: 'Repartidor asignado',
  courier_at_store: 'Repartidor en el establecimiento',
  picked_up: 'Pedido recogido',
  on_the_way: 'En camino',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
};

type Actor = 'merchant' | 'courier';

/**
 * Siguiente acción habitual de cada actor, solo para mostrar el botón correcto.
 * La autorización real está en la base de datos (transition_order); una prueba de
 * integración comprueba que ambas definiciones coincidan.
 */
export const NEXT_STATUS: Record<Actor, Partial<Record<OrderStatus, OrderStatus>>> = {
  merchant: {
    pending_confirmation: 'confirmed',
    confirmed: 'preparing',
    preparing: 'ready_for_pickup',
  },
  courier: {
    courier_assigned: 'courier_at_store',
    courier_at_store: 'picked_up',
    picked_up: 'on_the_way',
    on_the_way: 'delivered',
  },
};

export function isFinalStatus(status: OrderStatus): boolean {
  return status === 'delivered' || status === 'cancelled';
}
