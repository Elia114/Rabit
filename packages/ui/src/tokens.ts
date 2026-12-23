import { isFinalStatus, type OrderStatus } from '@rabit/types';

export const colors = {
  primary: '#FF7418',
  /** Naranja oscurecido para texto y enlaces: el principal no contrasta sobre blanco. */
  primaryText: '#B34700',
  ink: '#232323',
  muted: '#5F5F5F',
  background: '#FFFFFF',
  tint: '#FFF1E5',
  border: '#E6E1DC',
  success: '#0B6B3A',
  successTint: '#DDF5E6',
  danger: '#B3261E',
  dangerTint: '#FCE8E6',
} as const;

export const radius = { sm: 8, md: 14, lg: 20, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
/** Alto mínimo táctil recomendado. */
export const touchTarget = 48;

export type Tone = { text: string; background: string };

export function orderStatusTone(status: OrderStatus): Tone {
  if (status === 'cancelled') return { text: colors.danger, background: colors.dangerTint };
  if (status === 'on_the_way' || isFinalStatus(status)) {
    return { text: colors.success, background: colors.successTint };
  }
  return { text: colors.primaryText, background: colors.tint };
}

/** Relación de contraste WCAG entre dos colores #RRGGBB. */
export function contrastRatio(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r = 0, g = 0, bl = 0] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi = 0, lo = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
