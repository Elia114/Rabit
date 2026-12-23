import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { confirmDelivery, transitionOrder, type RabitDatabase } from '@rabit/api-client';
import { NEXT_STATUS, ORDER_STATUSES, type OrderStatus } from '@rabit/types';
import { assignCourier, createOrder, ids, login, one, sql } from './helpers';

let customer: RabitDatabase;
let customer2: RabitDatabase;
let owner: RabitDatabase;
let owner2: RabitDatabase;
let courier: RabitDatabase;
let courier2: RabitDatabase;
let admin: RabitDatabase;

beforeAll(async () => {
  [customer, customer2, owner, owner2, courier, courier2, admin] = await Promise.all(
    ['cliente', 'cliente2', 'negocio', 'negocio2', 'repartidor', 'repartidor2', 'admin'].map(login),
  ) as [RabitDatabase, RabitDatabase, RabitDatabase, RabitDatabase, RabitDatabase, RabitDatabase, RabitDatabase];
});
afterAll(() => sql.end());

const statusOf = async (id: string) =>
  (await one<{ status: OrderStatus }>('select status from orders where id = $1', [id])).status;

async function readyOrder() {
  const id = await createOrder();
  for (const to of ['confirmed', 'preparing', 'ready_for_pickup'] as const) {
    await transitionOrder(owner, id, to);
  }
  return id;
}
async function orderOnTheWay() {
  const id = await readyOrder();
  await assignCourier(id);
  for (const to of ['courier_at_store', 'picked_up', 'on_the_way'] as const) {
    await transitionOrder(courier, id, to);
  }
  return id;
}

describe('flujo del pedido', () => {
  it('recorre todo el camino, entrega con código y registra a cada responsable', async () => {
    const id = await orderOnTheWay();
    const { data } = await customer
      .from('order_delivery_codes').select('code').eq('order_id', id).single();
    expect(data?.code).toMatch(/^\d{4}$/);
    expect(await confirmDelivery(courier, id, data!.code)).toBe('delivered');
    // Repetir tras una desconexión es seguro.
    expect(await confirmDelivery(courier, id, data!.code)).toBe('delivered');

    const { rows } = await sql.query(
      `select to_status, actor_id, actor_capacity from order_status_history
       where order_id = $1 order by id`, [id]);
    expect(rows.map((r) => r.to_status)).toEqual(ORDER_STATUSES.filter((s) => s !== 'cancelled'));
    expect(rows[1]).toMatchObject({ actor_id: ids.owner, actor_capacity: 'merchant' });
    expect(rows.at(-1)).toMatchObject({ actor_id: ids.courier, actor_capacity: 'courier' });
  });

  it('las acciones que muestran las apps existen en la base de datos', async () => {
    const { rows } = await sql.query('select * from order_status_transitions');
    for (const [capacity, map] of Object.entries(NEXT_STATUS)) {
      for (const [from, to] of Object.entries(map)) {
        expect(rows).toContainEqual(
          expect.objectContaining({ capacity, from_status: from, to_status: to }));
      }
    }
    const { rows: labels } = await sql.query(
      'select unnest(enum_range(null::order_status))::text as s');
    expect(labels.map((r) => r.s)).toEqual([...ORDER_STATUSES]);
  });

  it('impide saltar estados y confirmar entregas sin código', async () => {
    const id = await createOrder();
    await expect(transitionOrder(owner, id, 'ready_for_pickup')).rejects.toThrow(/no permitida/);
    await expect(transitionOrder(customer, id, 'confirmed')).rejects.toThrow(/no permitida/);
    const moving = await orderOnTheWay();
    await expect(transitionOrder(courier, moving, 'delivered')).rejects.toThrow(/no permitida/);
    expect(await statusOf(moving)).toBe('on_the_way');
  });

  it('oculta los pedidos ajenos', async () => {
    const id = await createOrder();
    for (const stranger of [customer2, owner2, courier]) {
      await expect(transitionOrder(stranger, id, 'confirmed')).rejects.toThrow(/no encontrado/);
      expect((await stranger.from('orders').select('id').eq('id', id)).data).toEqual([]);
    }
  });

  it('bloquea el código tras cinco intentos, incluso si luego es correcto', async () => {
    const id = await orderOnTheWay();
    const { code } = await one<{ code: string }>(
      'select code from order_delivery_codes where order_id = $1', [id]);
    const wrong = code === '0000' ? '0001' : '0000';
    for (let i = 0; i < 5; i++) expect(await confirmDelivery(courier, id, wrong)).toBe('invalid_code');
    expect(await confirmDelivery(courier, id, code)).toBe('locked');
    await expect(confirmDelivery(courier2, id, code)).rejects.toThrow(/no encontrado/);
  });

  it('exige motivo al cancelar desde el negocio y no permite cancelar tarde al cliente', async () => {
    const id = await createOrder();
    await expect(transitionOrder(owner, id, 'cancelled')).rejects.toThrow(/motivo/);
    await transitionOrder(owner, id, 'cancelled', 'Sin insumos');
    const { reason } = await one<{ reason: string }>(
      'select reason from order_status_history where order_id = $1 order by id desc', [id]);
    expect(reason).toBe('Sin insumos');

    const own = await createOrder();
    await transitionOrder(customer, own, 'cancelled');
    const confirmed = await createOrder();
    await transitionOrder(owner, confirmed, 'confirmed');
    await expect(transitionOrder(customer, confirmed, 'cancelled')).rejects.toThrow(/no permitida/);
  });

  it('ni el SQL directo puede saltarse la máquina de estados', async () => {
    const id = await createOrder();
    await expect(sql.query(`update orders set status = 'delivered' where id = $1`, [id]))
      .rejects.toThrow();
  });

  it('reasignar libera al repartidor anterior', async () => {
    const id = await readyOrder();
    await assignCourier(id);
    await transitionOrder(admin, id, 'ready_for_pickup', 'Moto averiada');
    expect((await one<{ courier_id: null }>('select courier_id from orders where id = $1', [id]))
      .courier_id).toBeNull();
    await assignCourier(id, ids.courier2);
    expect(await statusOf(id)).toBe('courier_assigned');
  });
});

describe('concurrencia e idempotencia', () => {
  it('dos asignaciones simultáneas: solo una gana', async () => {
    const id = await readyOrder();
    const results = await Promise.allSettled([
      assignCourier(id, ids.courier), assignCourier(id, ids.courier2)]);
    expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
  });

  it('diez confirmaciones simultáneas dejan un solo registro', async () => {
    const id = await createOrder();
    await Promise.all(Array.from({ length: 10 }, () => transitionOrder(owner, id, 'confirmed')));
    const { n } = await one<{ n: number }>(
      `select count(*)::int n from order_status_history
       where order_id = $1 and to_status = 'confirmed'`, [id]);
    expect(n).toBe(1);
  });

  it('la misma clave de compra no crea dos pedidos', async () => {
    const key = randomUUID();
    await createOrder({ key });
    await expect(createOrder({ key })).rejects.toThrow(/idempotency_key/);
  });
});

describe('pagos', () => {
  const pay = (order: string, amount = 2805) => one<{ id: string }>(
    `insert into payments (order_id, method, amount_cents) values ($1, 'card', $2) returning id`,
    [order, amount]);

  it('un pedido con tarjeta no se confirma sin pago autorizado', async () => {
    const id = await createOrder({ method: 'card' });
    await expect(transitionOrder(owner, id, 'confirmed')).rejects.toThrow(/pago/);
    const payment = await pay(id);
    await sql.query(`update payments set status = 'authorized' where id = $1`, [payment.id]);
    expect((await transitionOrder(owner, id, 'confirmed'))?.status).toBe('confirmed');
  });

  it('impide cobros dobles, importes alterados y transiciones inválidas', async () => {
    const id = await createOrder({ method: 'card' });
    await expect(pay(id, 100)).rejects.toThrow(/importe/);
    const payment = await pay(id);
    await expect(pay(id)).rejects.toThrow(/one_live_payment_per_order/);
    await expect(sql.query(`update payments set status = 'refunded' where id = $1`, [payment.id]))
      .rejects.toThrow(/no permitida/);
  });

  it('un webhook repetido se guarda una sola vez', async () => {
    const event = randomUUID();
    const insert = () => sql.query(
      `insert into payment_events (provider, event_id, payload) values ('sandbox', $1, '{}')`,
      [event]);
    await insert();
    await expect(insert()).rejects.toThrow(/payment_events_provider_event_id_key/);
  });
});

describe('ubicación y chat', () => {
  it('el GPS solo se comparte durante el reparto y solo con su cliente', async () => {
    const id = await orderOnTheWay();
    const point = { courier_id: ids.courier, order_id: id, lat: -12.118, lng: -77.028 };
    expect((await courier.from('courier_locations').insert(point)).error).toBeNull();
    expect((await courier2.from('courier_locations')
      .insert({ ...point, courier_id: ids.courier2 })).error?.code).toBe('42501');
    const seen = (db: RabitDatabase) =>
      db.from('courier_locations').select('lat').eq('order_id', id);
    expect((await seen(customer)).data).toHaveLength(1);
    expect((await seen(customer2)).data).toEqual([]);
    expect((await seen(owner)).data).toEqual([]);

    await transitionOrder(admin, id, 'delivered', 'Entrega confirmada por teléfono');
    expect((await seen(customer)).data).toEqual([]);
    expect((await courier.from('courier_locations').insert(point)).error?.code).toBe('42501');
    expect((await courier.from('order_delivery_details').select().eq('order_id', id)).data)
      .toEqual([]);
  });

  it('el chat es solo entre cliente y repartidor', async () => {
    const id = await orderOnTheWay();
    const send = (db: RabitDatabase, sender_id: string) =>
      db.from('chat_messages').insert({ order_id: id, sender_id, body: 'Hola' });
    expect((await send(customer, ids.customer)).error).toBeNull();
    expect((await send(courier, ids.courier)).error).toBeNull();
    expect((await send(owner, ids.owner)).error?.code).toBe('42501');
    expect((await send(courier, ids.customer)).error?.code).toBe('42501');
  });

  it('el negocio no recibe la dirección ni el código, y el repartidor tampoco el código', async () => {
    const id = await orderOnTheWay();
    expect((await owner.from('order_delivery_details').select().eq('order_id', id)).data).toEqual([]);
    expect((await courier.from('order_delivery_details').select().eq('order_id', id)).data)
      .toHaveLength(1);
    for (const db of [owner, courier]) {
      expect((await db.from('order_delivery_codes').select().eq('order_id', id)).data).toEqual([]);
    }
  });
});
