export const ROLES = ['customer', 'courier', 'merchant', 'support', 'finance', 'admin'] as const;
export type Role = (typeof ROLES)[number];
