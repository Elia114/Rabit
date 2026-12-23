import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { chunkedStorage, createDemoDatabase, createRabitClient, errorMessage } from '@rabit/api-client';
import { NEXT_STATUS, ORDER_STATUSES, ORDER_STATUS_LABELS, formatPEN } from '@rabit/types';
import { colors, contrastRatio, orderStatusTone } from '@rabit/ui';
import { addressSchema, payoutSchema, peruvianMobile, ruc, signUpSchema } from '@rabit/validation';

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

describe('cuenta de cobro', () => {
  const base = { bankName: '', holderName: 'Ana Prueba' };
  it('usa CCI para banco y celular para Yape o Plin', () => {
    const bank = { ...base, kind: 'bank', bankName: 'BCP', accountNumber: '002-193-00123456789012' };
    expect(payoutSchema.parse(bank).accountNumber).toBe('00219300123456789012');
    expect(payoutSchema.safeParse({ ...bank, bankName: '' }).success).toBe(false);
    expect(payoutSchema.parse({ ...base, kind: 'yape', accountNumber: '987 654 321' }).accountNumber)
      .toBe('+51987654321');
    expect(payoutSchema.safeParse({ ...base, kind: 'plin', accountNumber: '123' }).success).toBe(false);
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

describe('sesión en el celular', () => {
  const memory = () => {
    const data = new Map<string, string>();
    return {
      data,
      getItemAsync: async (key: string) => data.get(key) ?? null,
      setItemAsync: async (key: string, value: string) => void data.set(key, value),
      deleteItemAsync: async (key: string) => void data.delete(key),
    };
  };
  it('guarda sesiones largas por partes y no deja restos', async () => {
    const store = memory();
    const storage = chunkedStorage(store);
    const long = 'x'.repeat(5000);
    await storage.setItem('sesion', long);
    expect(await storage.getItem('sesion')).toBe(long);
    expect(Math.max(...[...store.data.values()].map((v) => v.length))).toBeLessThanOrEqual(1800);
    await storage.setItem('sesion', 'corta');
    expect(await storage.getItem('sesion')).toBe('corta');
    await storage.removeItem('sesion');
    expect(store.data.size).toBe(0);
  });
  it('trata una sesión incompleta como inexistente', async () => {
    const store = memory();
    const storage = chunkedStorage(store);
    await storage.setItem('sesion', 'x'.repeat(5000));
    store.data.delete('sesion.1');
    expect(await storage.getItem('sesion')).toBeNull();
  });
});

it('los errores se muestran en español y sin detalles internos', () => {
  expect(errorMessage({ code: 'PT409', message: 'Tienes un pedido en curso' })).toBe('Tienes un pedido en curso');
  expect(errorMessage({ code: '23505', message: 'duplicate key value' })).toMatch(/Algo salió mal/);
  expect(errorMessage(new TypeError('Failed to fetch'))).toMatch(/conexión/);
});

describe('modo de demostración', () => {
  it('permite entrar, guardar direcciones y registrarse como repartidor sin servidor', async () => {
    const db = createDemoDatabase();
    await db.auth.signInWithPassword({ email: 'demo@rabit.test', password: 'cualquiera' });
    expect((await db.from('merchants').select('name')).data?.length).toBeGreaterThan(0);
    const point = { p_line: 'Av. Demo 1', p_district: 'Lima', p_lat: -12, p_lng: -77 };
    await db.rpc('save_address', { ...point, p_label: 'Trabajo', p_is_default: true });
    const defaults = await db.from('addresses').select('label').eq('is_default', true);
    expect(defaults.data).toMatchObject([{ label: 'Trabajo' }]);
    await db.rpc('register_courier',
      { p_document_type: 'DNI', p_document_number: '12345678', p_vehicle_type: 'bicycle' });
    expect((await db.from('couriers').select('status').single()).data).toMatchObject({ status: 'pending' });
  });
});
