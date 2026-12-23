import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { createRabitClient, type RabitDatabase } from '@rabit/api-client';

/** Las pruebas usan el Supabase local (npm run db:start), nunca un proyecto remoto. */
const status = JSON.parse(
  execFileSync('npx', ['supabase', 'status', '-o', 'json'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }),
) as { API_URL: string; DB_URL: string; PUBLISHABLE_KEY: string; MAILPIT_URL: string };

for (const url of [status.API_URL, status.DB_URL]) {
  if (!['127.0.0.1', 'localhost'].includes(new URL(url).hostname)) {
    throw new Error('Las pruebas de integración solo se ejecutan contra Supabase local');
  }
}

export const apiUrl = status.API_URL;

/** Conexión de superusuario: solo prepara y comprueba datos. */
export const sql = new pg.Pool({ connectionString: status.DB_URL, max: 4 });

export const anonymous = () =>
  createRabitClient(status.API_URL, status.PUBLISHABLE_KEY, { auth: { persistSession: false } });

export async function login(name: string): Promise<RabitDatabase> {
  const db = anonymous();
  const { error } = await db.auth.signInWithPassword({
    email: `${name}@rabit.test`,
    password: 'RabitDemo2026!',
  });
  if (error) throw error;
  return db;
}

const user = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
export const ids = {
  admin: user(1),
  customer: user(2),
  customer2: user(3),
  owner: user(4),
  owner2: user(5),
  courier: user(6),
  courier2: user(7),
  merchant: '10000000-0000-4000-8000-000000000001',
  merchant2: '10000000-0000-4000-8000-000000000002',
  pendingMerchant: '10000000-0000-4000-8000-000000000003',
  branch: '20000000-0000-4000-8000-000000000001',
};

export async function createOrder(options: { method?: string; key?: string } = {}) {
  const { rows } = await sql.query<{ id: string }>(
    `insert into orders (customer_id, merchant_id, branch_id, payment_method, subtotal_cents,
       delivery_fee_cents, service_fee_cents, total_cents, idempotency_key)
     values ($1, $2, $3, $4, 2290, 400, 115, 2805, $5) returning id`,
    [ids.customer, ids.merchant, ids.branch, options.method ?? 'cash', options.key ?? randomUUID()],
  );
  const id = rows[0]!.id;
  await sql.query(
    `insert into order_delivery_details values ($1, 'Cliente Demo', '+51900000000',
       'Dirección de demostración 300', null, st_point(-77.025, -12.115)::geography)`,
    [id],
  );
  return id;
}

/** Simula al sistema: asigna repartidor. El motor real de asignación llega en la fase 3. */
export async function assignCourier(orderId: string, courierId = ids.courier) {
  const client = await sql.connect();
  try {
    await client.query('begin');
    await client.query(
      `insert into delivery_assignments (order_id, courier_id, status, expires_at)
       values ($1, $2, 'accepted', now() + interval '1 minute')`,
      [orderId, courierId],
    );
    await client.query(
      `update orders set courier_id = $2, status = 'courier_assigned' where id = $1`,
      [orderId, courierId],
    );
    await client.query('commit');
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    client.release();
  }
}

export async function one<T>(query: string, params: unknown[] = []): Promise<T> {
  const { rows } = await sql.query(query, params);
  return rows[0] as T;
}

/** Código de 6 dígitos del último correo recibido en el buzón local de pruebas. */
export async function emailCode(email: string): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const query = encodeURIComponent(`to:"${email}"`);
    const response = await fetch(`${status.MAILPIT_URL}/api/v1/search?query=${query}&limit=1`);
    const { messages } = (await response.json()) as { messages: { ID: string }[] };
    if (messages[0]) {
      const mail = await fetch(`${status.MAILPIT_URL}/api/v1/message/${messages[0].ID}`);
      const { HTML } = (await mail.json()) as { HTML: string };
      const code = />(\d{6})</.exec(HTML)?.[1];
      if (code) return code;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`No llegó ningún código a ${email}`);
}

export async function clearMail(email: string) {
  const query = encodeURIComponent(`to:"${email}"`);
  await fetch(`${status.MAILPIT_URL}/api/v1/search?query=${query}`, { method: 'DELETE' });
}

/** Crea una cuenta como lo hace la app: registro, código del correo y sesión. */
export async function newAccount(name = 'Persona Nueva') {
  const db = anonymous();
  const email = `prueba-${randomUUID()}@rabit.test`;
  const { data, error } = await db.auth.signUp({
    email,
    password: 'RabitDemo2026!',
    options: { data: { full_name: name, contact_phone: '+51987654321', role: 'admin' } },
  });
  if (error) throw error;
  const verified = await db.auth.verifyOtp({ email, token: await emailCode(email), type: 'email' });
  if (verified.error) throw verified.error;
  return { db, email, id: data.user!.id };
}
