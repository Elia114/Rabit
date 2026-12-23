import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import { replaceImage, type RabitDatabase } from '@rabit/api-client';
import { apiUrl, ids, login, newAccount, one, sql } from './helpers';

afterAll(() => sql.end());

const image = { body: new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: 'image/jpeg' }),
  contentType: 'image/jpeg' };
const digits = (n: number) => String(Math.floor(Math.random() * 10 ** n)).padStart(n, '0');

async function newCourier() {
  const account = await newAccount();
  const { error } = await account.db.rpc('register_courier',
    { p_document_type: 'DNI', p_document_number: digits(8), p_vehicle_type: 'bicycle' });
  if (error) throw error;
  return account;
}
const objects = async (owner: string) => (await sql.query<{ bucket_id: string }>(
  'select bucket_id from storage.objects where name like $1 order by bucket_id', [`${owner}/%`])).rows;
const setPhoto = (db: RabitDatabase, id: string, previous: string | null) =>
  replaceImage(db, { ownerId: id, name: 'foto', previous }, image, (photo_path) =>
    db.from('couriers').update({ photo_path }).eq('user_id', id));

describe('fotos y logotipos', () => {
  it('cambiar la foto borra la anterior y no permite usar archivos ajenos', async () => {
    const { db, id } = await newCourier();
    const first = await setPhoto(db, id, null);
    const second = await setPhoto(db, id, first);
    expect((await one<{ photo_path: string }>(
      'select photo_path from couriers where user_id = $1', [id])).photo_path).toBe(second);
    expect(await objects(id)).toHaveLength(1);
    const stolen = await db.from('couriers')
      .update({ photo_path: `${ids.courier}/foto.jpg` }).eq('user_id', id);
    expect(stolen.error?.code).toBe('23514');
    // Solo se puede tocar la foto, nunca el estado.
    expect((await db.from('couriers').update({ status: 'approved' }).eq('user_id', id)).error?.code)
      .toBe('42501');
  });

  it('solo el dueño o gerente cambia el logo de su negocio', async () => {
    const other = await login('negocio2');
    await expect(replaceImage(other, { ownerId: ids.merchant, name: 'logo', previous: null }, image,
      (logo_path) => other.from('merchants').update({ logo_path }).eq('id', ids.merchant)))
      .rejects.toThrow();
    const owner = await login('negocio');
    await replaceImage(owner, { ownerId: ids.merchant, name: 'logo', previous: null }, image,
      (logo_path) => owner.from('merchants').update({ logo_path }).eq('id', ids.merchant));
    expect((await one<{ logo_path: string }>(
      'select logo_path from merchants where id = $1', [ids.merchant])).logo_path).toMatch(/logo-/);
  });
});

describe('cuenta de cobro', () => {
  it('valida los datos, conserva una sola y nadie más la ve', async () => {
    const { db, id } = await newCourier();
    const holder = { p_holder_name: 'Persona Nueva' };
    expect((await db.rpc('save_courier_payout',
      { ...holder, p_kind: 'bank', p_account_number: '123', p_bank_name: 'BCP' })).error?.message)
      .toMatch(/CCI/);
    expect((await db.rpc('save_courier_payout',
      { ...holder, p_kind: 'yape', p_account_number: '+51987654321' })).error).toBeNull();
    expect((await db.rpc('save_courier_payout', { ...holder, p_kind: 'bank', p_bank_name: 'BCP',
      p_account_number: '002-193-00123456789012' })).error).toBeNull();
    expect((await db.from('payout_accounts').select('kind, account_number')).data)
      .toEqual([{ kind: 'bank', account_number: '00219300123456789012' }]);
    for (const name of ['repartidor', 'negocio', 'soporte']) {
      expect((await (await login(name)).from('payout_accounts').select('id').eq('courier_id', id)).data)
        .toEqual([]);
    }
  });
});

describe('horarios', () => {
  const read = async () => (await sql.query(
    'select weekday, opens_at from merchant_hours where branch_id = $1 order by weekday', [ids.branch]))
    .rows;
  it('reemplaza la semana completa y un error no borra lo anterior', async () => {
    const owner = await login('negocio');
    const save = (db: RabitDatabase, p_hours: { weekday: number; opens_at: string; closes_at: string }[]) =>
      db.rpc('save_branch_hours', { p_branch_id: ids.branch, p_hours });
    const week = [1, 5].map((weekday) => ({ weekday, opens_at: '10:00', closes_at: '02:00' }));
    expect((await save(owner, week)).error).toBeNull();
    const saved = [1, 5].map((weekday) => ({ weekday, opens_at: '10:00:00' }));
    expect(await read()).toEqual(saved);
    expect((await save(owner, [{ weekday: 9, opens_at: '10:00', closes_at: '11:00' }])).error?.message)
      .toMatch(/no válido/);
    expect((await save(owner, [{ weekday: 1, opens_at: 'tarde', closes_at: '11:00' }])).error?.message)
      .toMatch(/no válido/);
    expect((await save(await login('negocio2'), [])).error?.message).toMatch(/no encontrada/);
    expect(await read()).toEqual(saved);
  });
});

describe('borrado de archivos de cuentas eliminadas', () => {
  const secret = /CRON_SECRET=(.+)/.exec(readFileSync('supabase/functions/.env', 'utf8'))![1]!.trim();
  const purge = (value: string) => fetch(`${apiUrl}/functions/v1/purge-files`, {
    method: 'POST', headers: { 'x-cron-secret': value } });

  it('exige el secreto, borra solo los archivos anotados y limpia la auditoría', async () => {
    const { db, id } = await newCourier();
    const kept = await newCourier();
    await setPhoto(kept.db, kept.id, null);
    await setPhoto(db, id, null);
    await db.storage.from('documents').upload(`${id}/${randomUUID()}.jpg`, image.body,
      { contentType: 'image/jpeg' });
    await db.rpc('save_courier_payout',
      { p_kind: 'yape', p_account_number: '+51911222333', p_holder_name: 'Titular Secreto' });
    expect((await db.rpc('delete_account')).error).toBeNull();
    // El token sigue vigente, pero ya no puede subir archivos.
    expect((await db.storage.from('documents').upload(`${id}/x.jpg`, image.body,
      { contentType: 'image/jpeg' })).error).not.toBeNull();
    const { rows } = await sql.query(
      `select 1 from audit_logs where to_jsonb(audit_logs)::text ~ $1 and to_jsonb(audit_logs)::text ~ 'Titular Secreto'`,
      [id]);
    expect(rows).toEqual([]);

    expect((await purge('incorrecto')).status).toBe(401);
    expect(await objects(id)).toEqual([{ bucket_id: 'documents' }, { bucket_id: 'public-media' }]);
    expect((await purge(secret)).status).toBe(200);
    expect(await objects(id)).toEqual([]);
    expect(await objects(kept.id)).toHaveLength(1);
    expect(await (await purge(secret)).json()).toEqual({ deleted: 0, more: false });
  });
});
