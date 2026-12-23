import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { RabitDatabase } from '@rabit/api-client';
import { anonymous, ids, login, one, sql } from './helpers';

let customer: RabitDatabase;
let owner: RabitDatabase;
let owner2: RabitDatabase;
let courier: RabitDatabase;
let admin: RabitDatabase;
beforeAll(async () => {
  customer = await login('cliente');
  owner = await login('negocio');
  owner2 = await login('negocio2');
  courier = await login('repartidor');
  admin = await login('admin');
});
afterAll(() => sql.end());

it('todas las tablas públicas tienen RLS', async () => {
  const { rows } = await sql.query(
    `select relname from pg_class where relnamespace = 'public'::regnamespace
     and relkind = 'r' and not relrowsecurity`);
  expect(rows).toEqual([]);
});

it('existen todas las tablas pedidas en la especificación', async () => {
  const required = ['users', 'profiles', 'roles', 'user_roles', 'addresses', 'merchants',
    'merchant_branches', 'merchant_hours', 'categories', 'products', 'product_variants',
    'product_addons', 'inventory', 'couriers', 'courier_documents', 'courier_locations',
    'couriers_availability', 'orders', 'order_items', 'order_status_history',
    'delivery_assignments', 'delivery_events', 'payments', 'refunds', 'commissions',
    'merchant_settlements', 'courier_settlements', 'promotions', 'coupons', 'reviews',
    'notifications', 'chat_messages', 'support_tickets', 'delivery_zones', 'delivery_rates',
    'audit_logs'];
  const { rows } = await sql.query(`select tablename from pg_tables where schemaname = 'public'`);
  expect(rows.map((r) => r.tablename)).toEqual(expect.arrayContaining(required));
});

describe('visitante sin sesión', () => {
  it('ve el catálogo aprobado, pero no negocios pendientes', async () => {
    const { data } = await anonymous().from('merchants').select('id');
    const seen = data?.map((m) => m.id);
    expect(seen).toContain(ids.merchant);
    expect(seen).not.toContain(ids.pendingMerchant);
  });
  it.each(['users', 'orders', 'payments', 'coupons', 'merchant_business_details', 'audit_logs'] as const)(
    'no puede leer %s', async (table) => {
      expect((await anonymous().from(table).select('*').limit(1)).error?.code).toBe('42501');
    });
  it('no puede ejecutar funciones de pedidos', async () => {
    const { error } = await anonymous()
      .rpc('transition_order', { p_order_id: randomUUID(), p_to: 'confirmed' });
    expect(error?.code).toBe('42501');
  });
});

describe('cliente', () => {
  it('no puede darse roles, crear pedidos ni marcar pagos directamente', async () => {
    const role = await customer.from('user_roles')
      .insert({ user_id: ids.customer, role_code: 'admin' });
    expect(role.error?.code).toBe('42501');
    const order = await customer.from('orders').insert({
      customer_id: ids.customer, merchant_id: ids.merchant, branch_id: ids.branch,
      payment_method: 'cash', subtotal_cents: 1, delivery_fee_cents: 0, service_fee_cents: 0,
      total_cents: 1, idempotency_key: randomUUID() });
    expect(order.error?.code).toBe('42501');
    const payment = await customer.from('payments').update({ status: 'paid' }).eq('id', randomUUID());
    expect(payment.error?.code).toBe('42501');
  });
  it('el registro ignora un rol enviado en los metadatos', async () => {
    const { data, error } = await anonymous().auth.signUp({
      email: `nuevo-${randomUUID()}@rabit.test`, password: 'RabitDemo2026!',
      options: { data: { full_name: 'Nueva Cuenta', role: 'admin' } } });
    expect(error).toBeNull();
    const { rows } = await sql.query(
      'select role_code from user_roles where user_id = $1', [data.user!.id]);
    expect(rows).toEqual([{ role_code: 'customer' }]);
  });
  it('solo ve su propia cuenta y sus direcciones, y no los cupones', async () => {
    expect((await customer.from('users').select('id')).data).toEqual([{ id: ids.customer }]);
    const { data } = await customer.from('addresses').select('user_id');
    expect(data?.length).toBeGreaterThan(0);
    expect(new Set(data?.map((a) => a.user_id))).toEqual(new Set([ids.customer]));
    expect((await customer.from('coupons').select('code')).data).toEqual([]);
  });
  it('no puede usar funciones de administración', async () => {
    const { error } = await customer
      .rpc('set_user_role', { p_user: ids.customer, p_role: 'admin', p_granted: true });
    expect(error?.message).toBe('No autorizado');
  });
});

describe('negocio', () => {
  it('edita sus productos y no los de otro negocio', async () => {
    const edit = (db: RabitDatabase) => db.from('products')
      .update({ section: 'Pollos' }).eq('merchant_id', ids.merchant).select('id');
    expect((await edit(owner)).data?.length).toBeGreaterThan(0);
    expect((await edit(owner2)).data).toEqual([]);
    const foreign = await owner2.from('products')
      .insert({ merchant_id: ids.merchant, name: 'Intruso', price_cents: 1 });
    expect(foreign.error?.code).toBe('42501');
  });
  it('no puede aprobarse, cambiar su comisión ni ver la de otros', async () => {
    expect((await owner.from('merchants').update({ status: 'approved' }).eq('id', ids.merchant))
      .error?.code).toBe('42501');
    expect((await owner.from('merchant_business_details')
      .update({ commission_bps: 0 }).eq('merchant_id', ids.merchant)).error?.code).toBe('42501');
    expect((await owner.from('merchant_business_details').select('merchant_id')).data)
      .toEqual([{ merchant_id: ids.merchant }]);
  });
});

describe('archivos', () => {
  const file = new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: 'image/jpeg' });
  it('cada repartidor sube y lee solo en su carpeta privada', async () => {
    const path = `${ids.courier}/${randomUUID()}.jpg`;
    const bucket = (db: RabitDatabase) => db.storage.from('documents');
    expect((await bucket(courier).upload(path, file)).error).toBeNull();
    expect((await bucket(courier).upload(`${ids.courier2}/x.jpg`, file)).error).not.toBeNull();
    expect((await bucket(customer).download(path)).error).not.toBeNull();
    expect((await bucket(admin).download(path)).error).toBeNull();
  });
});

describe('administración', () => {
  it('suspender una cuenta quita sus permisos al instante y queda auditado', async () => {
    const products = () => owner2.from('products')
      .update({ section: 'Hamburguesas' }).eq('merchant_id', ids.merchant2).select('id');
    const set = (p_status: 'active' | 'suspended') =>
      admin.rpc('set_user_status', { p_user: ids.owner2, p_status });
    expect((await set('suspended')).error).toBeNull();
    try {
      expect((await products()).data).toEqual([]);
    } finally {
      expect((await set('active')).error).toBeNull();
    }
    expect((await products()).data?.length).toBeGreaterThan(0);
    const log = await one<{ actor_id: string; after_data: { status: string } }>(
      `select actor_id, after_data from audit_logs where entity = 'users' and entity_id = $1
       order by id desc limit 1`, [ids.owner2]);
    expect(log).toMatchObject({ actor_id: ids.admin, after_data: { status: 'active' } });
  });
});
