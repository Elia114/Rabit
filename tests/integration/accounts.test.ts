import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { RabitDatabase } from '@rabit/api-client';
import {
  anonymous, clearMail, createOrder, emailCode, ids, login, newAccount, one, sql,
} from './helpers';

let admin: RabitDatabase;
beforeAll(async () => {
  admin = await login('admin');
});
afterAll(() => sql.end());

const jpeg = new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: 'image/jpeg' });
const point = { p_lat: -12.12, p_lng: -77.03 };
const address = { p_label: 'Casa', p_line: 'Av. Demo 123', p_district: 'Miraflores', ...point };
const digits = (n: number) => String(Math.floor(Math.random() * 10 ** n)).padStart(n, '0');

async function upload(db: RabitDatabase, owner: string) {
  const path = `${owner}/${randomUUID()}.jpg`;
  const { error } = await db.storage.from('documents').upload(path, jpeg);
  if (error) throw error;
  return path;
}

describe('registro e ingreso', () => {
  it('exige confirmar el correo y solo da el rol de cliente', async () => {
    const db = anonymous();
    const email = `prueba-${randomUUID()}@rabit.test`;
    const { data } = await db.auth.signUp({
      email, password: 'RabitDemo2026!',
      options: { data: { full_name: 'Ana Prueba', contact_phone: '+51987654321', role: 'admin' } },
    });
    expect(data.session).toBeNull();
    const early = await db.auth.signInWithPassword({ email, password: 'RabitDemo2026!' });
    expect(early.error?.code).toBe('email_not_confirmed');
    expect((await db.auth.verifyOtp({ email, token: '000000', type: 'email' })).error).not.toBeNull();
    const ok = await db.auth.verifyOtp({ email, token: await emailCode(email), type: 'email' });
    expect(ok.error).toBeNull();
    expect((await db.from('profiles').select('full_name, contact_phone').single()).data)
      .toEqual({ full_name: 'Ana Prueba', contact_phone: '+51987654321' });
    expect((await db.from('user_roles').select('role_code')).data)
      .toEqual([{ role_code: 'customer' }]);
  });

  it('recupera la contraseña con un código', async () => {
    const { email } = await newAccount();
    await clearMail(email);
    const db = anonymous();
    expect((await db.auth.resetPasswordForEmail(email)).error).toBeNull();
    const verified = await db.auth.verifyOtp({
      email, token: await emailCode(email), type: 'recovery' });
    expect(verified.error).toBeNull();
    expect((await db.auth.updateUser({ password: 'OtraClave2026!' })).error).toBeNull();
    const old = await anonymous().auth.signInWithPassword({ email, password: 'RabitDemo2026!' });
    expect(old.error?.code).toBe('invalid_credentials');
    const fresh = await anonymous().auth.signInWithPassword({ email, password: 'OtraClave2026!' });
    expect(fresh.error).toBeNull();
  });
});

describe('direcciones', () => {
  it('mantiene siempre una sola dirección principal', async () => {
    const { db } = await newAccount();
    const first = (await db.rpc('save_address', address)).data!;
    const second = (await db.rpc('save_address',
      { ...address, p_label: 'Trabajo', p_is_default: true })).data!;
    const defaults = async () =>
      (await db.from('addresses').select('id, lat, lng').eq('is_default', true)).data;
    expect(await defaults()).toEqual([{ id: second, lat: -12.12, lng: -77.03 }]);
    // Quitar la marca a la única principal no puede dejar a la persona sin ninguna.
    await db.rpc('save_address', { ...address, p_id: second, p_is_default: false });
    expect(await defaults()).toHaveLength(1);
    await db.rpc('delete_address', { p_id: second });
    expect((await defaults())?.map((a) => a.id)).toEqual([first]);
  });

  it('rechaza ubicaciones fuera del Perú y direcciones ajenas', async () => {
    const { db } = await newAccount();
    expect((await db.rpc('save_address', { ...address, p_lat: 40.4, p_lng: -3.7 })).error?.message)
      .toMatch(/Perú/);
    const { id } = await one<{ id: string }>(
      'select id from addresses where user_id = $1', [ids.customer]);
    expect((await db.rpc('save_address', { ...address, p_id: id })).error?.message)
      .toMatch(/no encontrada/);
    expect((await db.rpc('delete_address', { p_id: id })).error?.message).toMatch(/no encontrada/);
  });

  it('altas simultáneas dejan una sola principal', async () => {
    const { db } = await newAccount();
    const results = await Promise.all(Array.from({ length: 6 }, () =>
      db.rpc('save_address', { ...address, p_is_default: true })));
    expect(results.every((r) => r.error === null)).toBe(true);
    const { data } = await db.from('addresses').select('is_default');
    expect(data).toHaveLength(6);
    expect(data?.filter((a) => a.is_default)).toHaveLength(1);
  });
});

describe('alta de negocios', () => {
  it('registra, revisa documentos, aprueba y recién entonces se publica', async () => {
    const { db } = await newAccount();
    const category = await one<{ id: string }>(`select id from categories where slug = 'chifas'`);
    const form = {
      p_name: 'Chifa Ñandú & Hijos', p_category_id: category.id, p_legal_name: 'Chifa S.A.C.',
      p_ruc: `20${digits(9)}`, p_contact_phone: '+51987654321', p_address_line: 'Av. Demo 1',
      p_district: 'Lima', ...point };
    const { data: id, error } = await db.rpc('register_merchant', form);
    expect(error).toBeNull();
    const merchant = await one<{ status: string; slug: string }>(
      'select status, slug from merchants where id = $1', [id]);
    expect(merchant.status).toBe('pending');
    expect(merchant.slug).toMatch(/^chifa-nandu-hijos-[0-9a-f]{8}$/);
    expect((await one<{ commission_bps: number }>(
      'select commission_bps from merchant_business_details where merchant_id = $1', [id]))
      .commission_bps).toBe(1500);
    expect((await db.rpc('register_merchant', form)).error?.message).toMatch(/RUC ya está/);

    const visible = async () =>
      (await anonymous().from('merchants').select('id').eq('id', id!)).data?.length;
    const approve = () =>
      admin.rpc('review_account', { p_kind: 'merchant', p_id: id!, p_status: 'approved' });
    expect((await approve()).error?.message).toMatch(/Faltan documentos/);
    expect(await visible()).toBe(0);
    for (const kind of ['ruc_record', 'owner_identity']) {
      const path = await upload(db, id!);
      const doc = await db.rpc('submit_merchant_document',
        { p_merchant_id: id!, p_kind: kind, p_path: path });
      expect(doc.error).toBeNull();
      const self = await db.rpc('review_document',
        { p_kind: 'merchant', p_id: doc.data!, p_approved: true });
      expect(self.error?.message).toBe('No autorizado');
      expect((await admin.rpc('review_document',
        { p_kind: 'merchant', p_id: doc.data!, p_approved: true })).error).toBeNull();
    }
    expect((await approve()).error).toBeNull();
    expect(await visible()).toBe(1);
  });
});

describe('alta de repartidores', () => {
  it('no puede trabajar hasta que se aprueben todos sus documentos', async () => {
    const { db, id } = await newAccount();
    const form = { p_document_type: 'DNI', p_document_number: digits(8),
      p_vehicle_type: 'motorcycle' as const };
    expect((await db.rpc('register_courier', form)).error?.message).toMatch(/placa/);
    expect((await db.rpc('register_courier', { ...form, p_vehicle_plate: 'abc-123' })).error)
      .toBeNull();
    const online = () => db.from('couriers_availability')
      .update({ is_online: true }).eq('courier_id', id).select('courier_id');
    expect((await online()).data ?? []).toEqual([]);

    const kinds = ['identity_front', 'identity_back', 'license', 'soat', 'vehicle_card'];
    for (const p_kind of kinds) {
      const doc = await db.rpc('submit_courier_document', { p_kind, p_path: await upload(db, id) });
      expect(doc.error).toBeNull();
      if (p_kind !== 'soat') {
        await admin.rpc('review_document', { p_kind: 'courier', p_id: doc.data!, p_approved: true });
      } else {
        expect((await admin.rpc('review_document',
          { p_kind: 'courier', p_id: doc.data!, p_approved: false })).error?.message).toMatch(/motivo/);
        await admin.rpc('review_document',
          { p_kind: 'courier', p_id: doc.data!, p_approved: false, p_reason: 'Vencido' });
      }
    }
    const approve = () =>
      admin.rpc('review_account', { p_kind: 'courier', p_id: id, p_status: 'approved' });
    expect((await approve()).error?.message).toMatch(/Faltan documentos/);
    const again = await db.rpc('submit_courier_document',
      { p_kind: 'soat', p_path: await upload(db, id) });
    await admin.rpc('review_document', { p_kind: 'courier', p_id: again.data!, p_approved: true });
    expect((await approve()).error).toBeNull();
    expect((await online()).data).toHaveLength(1);
    // Ya aprobado, no puede cambiar de vehículo por su cuenta.
    expect((await db.rpc('register_courier', { ...form, p_vehicle_type: 'walking' })).error?.message)
      .toMatch(/ya fue revisada/);
    await admin.rpc('review_account',
      { p_kind: 'courier', p_id: id, p_status: 'suspended', p_note: 'Prueba' });
    expect((await online()).data ?? []).toEqual([]);
  });

  it('no acepta archivos inexistentes ni de otra persona', async () => {
    const { db } = await newAccount();
    await db.rpc('register_courier',
      { p_document_type: 'DNI', p_document_number: digits(8), p_vehicle_type: 'bicycle' });
    const courier = await login('repartidor');
    const foreign = await upload(courier, ids.courier);
    for (const p_path of [foreign, `${randomUUID()}/x.jpg`]) {
      expect((await db.rpc('submit_courier_document', { p_kind: 'identity_front', p_path }))
        .error?.message).toMatch(/No encontramos/);
    }
  });
});

describe('eliminación de cuenta', () => {
  it('borra los datos personales, libera el correo e impide volver a entrar', async () => {
    const { db, id, email } = await newAccount('Nombre Secreto');
    await db.rpc('save_address', address);
    const dni = digits(8);
    await db.rpc('register_courier',
      { p_document_type: 'DNI', p_document_number: dni, p_vehicle_type: 'bicycle' });
    await db.rpc('submit_courier_document',
      { p_kind: 'identity_front', p_path: await upload(db, id) });
    expect((await db.rpc('delete_account')).error).toBeNull();

    expect((await anonymous().auth.signInWithPassword({ email, password: 'RabitDemo2026!' })).error)
      .not.toBeNull();
    // La sesión anterior, aunque su token no haya vencido, ya no sirve para escribir.
    expect((await db.rpc('save_address', address)).error?.message).toMatch(/no está activa/);
    const { rows } = await sql.query(
      `select to_jsonb(t)::text as t from (select u.*, p.full_name, p.contact_phone, c.document_number
         from users u join profiles p on p.user_id = u.id left join couriers c on c.user_id = u.id
         where u.id = $1) t
       union all select to_jsonb(a)::text from audit_logs a where to_jsonb(a)::text like '%' || $1 || '%'
       union all select to_jsonb(a)::text from addresses a where user_id = $1
       union all select to_jsonb(a)::text from auth.users a where id = $1`, [id]);
    const everything = rows.map((r) => r.t).join('\n');
    for (const secret of [email, 'Nombre Secreto', '987654321', dni]) {
      expect(everything).not.toContain(secret);
    }
    expect((await one<{ n: number }>(
      'select count(*)::int n from file_deletions where path like $1', [`${id}/%`])).n).toBe(1);
    expect((await anonymous().auth.signUp({ email, password: 'RabitDemo2026!' })).error).toBeNull();
  });

  it('se niega con un pedido en curso, un negocio propio o un rol del equipo', async () => {
    await createOrder();
    const cases = { cliente: /pedido en curso/, negocio: /dueño/, admin: /equipo/ };
    for (const [name, message] of Object.entries(cases)) {
      expect((await (await login(name)).rpc('delete_account')).error?.message).toMatch(message);
    }
  });
});
