import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createRabitClient } from '@rabit/api-client';
import { NEXT_STATUS, ORDER_STATUSES, ORDER_STATUS_LABELS, formatPEN } from '@rabit/types';
import { colors, contrastRatio, orderStatusTone } from '@rabit/ui';
import { addressSchema, peruvianMobile, ruc, signUpSchema } from '@rabit/validation';

describe('dinero', () => {
  it.each([
    [0, 'S/ 0.00'],
    [1890, 'S/ 18.90'],
    [5, 'S/ 0.05'],
    [123456789, 'S/ 1,234,567.89'],
    [-350, '-S/ 3.50'],
  ])('%i céntimos → %s', (cents, text) => expect(formatPEN(cents)).toBe(text));

  it('rechaza fracciones de céntimo', () => {
    expect(() => formatPEN(18.9)).toThrow(RangeError);
  });
});

describe('estados', () => {
  it('todo estado tiene etiqueta y el flujo termina en entregado', () => {
    expect(Object.keys(ORDER_STATUS_LABELS)).toEqual([...ORDER_STATUSES]);
    let status = NEXT_STATUS.courier.courier_assigned;
    while (status && NEXT_STATUS.courier[status]) status = NEXT_STATUS.courier[status];
    expect(status).toBe('delivered');
  });
});

describe('validación', () => {
  it.each(['987654321', '+51 987 654 321', '51987654321', '987-654-321'])(
    'normaliza el celular %s',
    (value) => expect(peruvianMobile.parse(value)).toBe('+51987654321'),
  );
  it.each(['12345678', '887654321', '+1 987654321', ''])('rechaza el celular %s', (value) =>
    expect(peruvianMobile.safeParse(value).success).toBe(false),
  );
  it('comprueba el dígito verificador del RUC', () => {
    expect(ruc.safeParse('20100070970').success).toBe(true);
    expect(ruc.safeParse('20100070971').success).toBe(false);
  });
  it('rechaza contraseñas cortas y ubicaciones fuera del Perú', () => {
    const user = { fullName: 'Ana', email: 'ana@rabit.test', phone: '987654321' };
    expect(signUpSchema.safeParse({ ...user, password: 'corta' }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...user, password: 'suficiente1' }).success).toBe(true);
    const address = { label: 'Casa', line: 'Av. Demo 123', district: 'Lima' };
    expect(addressSchema.safeParse({ ...address, lat: -12.1, lng: -77 }).success).toBe(true);
    expect(addressSchema.safeParse({ ...address, lat: 40.4, lng: -3.7 }).success).toBe(false);
  });
});

describe('diseño', () => {
  it('los textos cumplen contraste AA (4.5:1)', () => {
    expect(contrastRatio(colors.ink, colors.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.primaryText, colors.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.muted, colors.tint)).toBeGreaterThanOrEqual(4.5);
    for (const status of ORDER_STATUSES) {
      const tone = orderStatusTone(status);
      expect(contrastRatio(tone.text, tone.background)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('el tema web usa los mismos colores que los tokens', () => {
    const css = readFileSync('packages/ui/src/theme.css', 'utf8');
    const names = { primary: 'primary', 'primary-text': 'primaryText', ink: 'ink', muted: 'muted',
      tint: 'tint', border: 'border', success: 'success', danger: 'danger' } as const;
    for (const [name, token] of Object.entries(names)) {
      expect(css).toContain(`--color-${name}: ${colors[token]};`);
    }
  });
});

it('el cliente rechaza una clave secreta', () => {
  expect(() => createRabitClient('http://localhost', 'sb_secret_x')).toThrow(/secreta/);
});
