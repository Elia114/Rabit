-- RABIT 12 · Fase 1: fotos, cuenta de cobro, horarios y borrado de archivos personales.

-- Una cuenta suspendida o eliminada no puede tocar archivos aunque su token siga vigente.
create or replace function private.owns_storage_path(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.users u where u.id = auth.uid() and u.status = 'active'
      and (split_part(p_name, '/', 1) = u.id::text or exists (
        select 1 from public.merchant_members m
        where m.merchant_id::text = split_part(p_name, '/', 1)
          and private.is_merchant_member(m.merchant_id, '{owner,manager}'))));
$$;

-- Imágenes públicas: la ruta siempre pertenece a la carpeta de su dueño.
alter table public.merchants
  add constraint merchants_logo_owner check (logo_path like id::text || '/%'),
  add constraint merchants_cover_owner check (cover_path like id::text || '/%');
alter table public.couriers
  add constraint couriers_photo_owner check (photo_path like user_id::text || '/%');
grant update (photo_path) on public.couriers to authenticated;
create policy couriers_update_photo on public.couriers for update to authenticated
  using (user_id = (select auth.uid()) and (select private.has_role('courier')))
  with check (user_id = (select auth.uid()));

-- Cuenta de cobro: una vigente por repartidor o negocio.
drop index public.payout_accounts_courier_idx;
drop index public.payout_accounts_merchant_idx;
create unique index payout_accounts_courier_idx on public.payout_accounts (courier_id);
create unique index payout_accounts_merchant_idx on public.payout_accounts (merchant_id);
create trigger payout_accounts_audit after insert or update or delete on public.payout_accounts
  for each row execute function private.audit_row('id');

create function public.save_courier_payout(
  p_kind text, p_account_number text, p_holder_name text, p_bank_name text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_active_user();
  v_number text := regexp_replace(p_account_number, '[\s-]', '', 'g');
  v_bank text := case when p_kind = 'bank' then nullif(btrim(p_bank_name), '') end;
begin
  if not exists (select 1 from public.couriers where user_id = v_user) then
    raise exception 'Completa primero tus datos de repartidor' using errcode = 'PT409';
  end if;
  if p_kind = 'bank' and (v_number !~ '^[0-9]{20}$' or v_bank is null) then
    raise exception 'Ingresa el banco y el CCI de 20 dígitos' using errcode = 'PT422';
  end if;
  if p_kind in ('yape', 'plin') and v_number !~ '^\+519[0-9]{8}$' then
    raise exception 'Ingresa el celular de la cuenta' using errcode = 'PT422';
  end if;
  if char_length(btrim(p_holder_name)) not between 2 and 120 then
    raise exception 'Ingresa el nombre del titular' using errcode = 'PT422';
  end if;
  insert into public.payout_accounts (courier_id, kind, bank_name, account_number, holder_name)
  values (v_user, p_kind, v_bank, v_number, btrim(p_holder_name))
  on conflict (courier_id) do update set kind = excluded.kind, bank_name = excluded.bank_name,
    account_number = excluded.account_number, holder_name = excluded.holder_name;
end $$;

-- Reemplaza el horario semanal completo. Corre con los permisos de quien llama: RLS decide.
create function public.save_branch_hours(p_branch_id uuid, p_hours jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if jsonb_typeof(p_hours) <> 'array' or jsonb_array_length(p_hours) > 21 then
    raise exception 'Horario no válido' using errcode = 'PT422';
  end if;
  if not exists (select 1 from public.merchant_branches b where b.id = p_branch_id
      and (private.is_merchant_member(b.merchant_id, '{owner,manager}')
        or private.has_role('admin'))) then
    raise exception 'Sucursal no encontrada' using errcode = 'PT404';
  end if;
  delete from public.merchant_hours where branch_id = p_branch_id;
  insert into public.merchant_hours (branch_id, weekday, opens_at, closes_at)
  select p_branch_id, h.weekday, h.opens_at, h.closes_at
  from jsonb_to_recordset(p_hours) as h (weekday smallint, opens_at time, closes_at time);
exception when not_null_violation or check_violation or unique_violation
    or invalid_datetime_format or datetime_field_overflow then
  raise exception 'Horario no válido' using errcode = 'PT422';
end $$;

-- La auditoría de la cuenta de cobro también se limpia al eliminar la cuenta.
create function private.redact_payout_audit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'deleted' and old.status <> 'deleted' then
    update public.audit_logs set before_data = null, after_data = null
    where entity = 'payout_accounts'
      and coalesce(before_data, after_data) ->> 'courier_id' = new.id::text;
  end if;
  return null;
end $$;
create trigger redact_payout_audit after update of status on public.users
  for each row execute function private.redact_payout_audit();

create index file_deletions_pending_idx on public.file_deletions (id) where deleted_at is null;

revoke execute on function
  public.save_courier_payout(text, text, text, text),
  public.save_branch_hours(uuid, jsonb),
  private.redact_payout_audit()
  from public, anon, authenticated;
grant execute on function
  public.save_courier_payout(text, text, text, text),
  public.save_branch_hours(uuid, jsonb)
  to authenticated;
