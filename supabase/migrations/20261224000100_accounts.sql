-- RABIT 11 · Fase 1: cuentas, direcciones, altas y validación de documentos.

-- Teléfono de contacto declarado por la persona. users.phone queda reservado para el número
-- verificado por SMS cuando exista un proveedor.
alter table public.profiles add column contact_phone text
  check (contact_phone ~ '^\+519[0-9]{8}$');
grant update (contact_phone) on public.profiles to authenticated;

alter table public.merchants add column review_note text;
alter table public.couriers add column review_note text;
alter table public.merchant_documents add column rejection_reason text,
  add column reviewed_by uuid references public.users (id) on delete set null;

-- Coordenadas legibles para las apps (la API devuelve geography en binario).
alter table public.addresses
  add column lat double precision generated always as
    (extensions.st_y(location::extensions.geometry)) stored,
  add column lng double precision generated always as
    (extensions.st_x(location::extensions.geometry)) stored;
alter table public.merchant_branches
  add column lat double precision generated always as
    (extensions.st_y(location::extensions.geometry)) stored,
  add column lng double precision generated always as
    (extensions.st_x(location::extensions.geometry)) stored;

create or replace function private.handle_new_auth_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_phone text := new.raw_user_meta_data ->> 'contact_phone';
begin
  insert into public.users (id, email, phone) values (new.id, new.email, new.phone);
  insert into public.profiles (user_id, full_name, contact_phone)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120),
          case when v_phone ~ '^\+519[0-9]{8}$' then v_phone end);
  insert into public.user_roles (user_id, role_code) values (new.id, 'customer');
  return new;
end $$;

-- Usuario activo que llama a la función; falla si no hay sesión o la cuenta está suspendida.
create function private.require_active_user() returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.users where id = auth.uid() and status = 'active') then
    raise exception 'Tu cuenta no está activa' using errcode = 'PT403';
  end if;
  return auth.uid();
end $$;

create function private.require_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_role('admin') then
    raise exception 'No autorizado' using errcode = 'PT403';
  end if;
end $$;

create function private.peru_point(p_lat double precision, p_lng double precision)
returns extensions.geography language plpgsql immutable set search_path = '' as $$
begin
  if p_lat is null or p_lng is null
     or p_lat not between -18.4 and 0.1 or p_lng not between -81.4 and -68.6 then
    raise exception 'La ubicación debe estar en el Perú' using errcode = 'PT422';
  end if;
  return extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)
    ::extensions.geography;
end $$;

-- Direcciones -----------------------------------------------------------------
-- Escritura solo por función: mantiene una única dirección principal de forma atómica.
revoke insert, update, delete on public.addresses from authenticated;

create function public.save_address(
  p_label text, p_line text, p_district text, p_lat double precision, p_lng double precision,
  p_reference text default null, p_is_default boolean default false, p_id uuid default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_active_user();
  v_point extensions.geography := private.peru_point(p_lat, p_lng);
  v_default boolean;
  v_id uuid;
begin
  -- Serializa los cambios de direcciones de la misma persona.
  perform 1 from public.users where id = v_user for update;
  v_default := p_is_default or not exists (
    select 1 from public.addresses where user_id = v_user and is_default
      and id is distinct from p_id);
  if v_default then
    update public.addresses set is_default = false where user_id = v_user and is_default;
  end if;
  if p_id is null then
    if (select count(*) from public.addresses where user_id = v_user) >= 20 then
      raise exception 'Puedes guardar hasta 20 direcciones' using errcode = 'PT422';
    end if;
    insert into public.addresses (user_id, label, line, district, reference, location, is_default)
    values (v_user, btrim(p_label), btrim(p_line), btrim(p_district),
            nullif(btrim(p_reference), ''), v_point, v_default)
    returning id into v_id;
  else
    update public.addresses set label = btrim(p_label), line = btrim(p_line),
      district = btrim(p_district), reference = nullif(btrim(p_reference), ''),
      location = v_point, is_default = v_default
    where id = p_id and user_id = v_user returning id into v_id;
    if v_id is null then
      raise exception 'Dirección no encontrada' using errcode = 'PT404';
    end if;
  end if;
  return v_id;
end $$;

create function public.delete_address(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_active_user();
  v_was_default boolean;
begin
  perform 1 from public.users where id = v_user for update;
  delete from public.addresses where id = p_id and user_id = v_user
  returning is_default into v_was_default;
  if not found then raise exception 'Dirección no encontrada' using errcode = 'PT404'; end if;
  if v_was_default then
    update public.addresses set is_default = true where id = (
      select id from public.addresses where user_id = v_user order by created_at desc limit 1);
  end if;
end $$;

-- Alta de negocios --------------------------------------------------------------
create function public.register_merchant(
  p_name text, p_category_id uuid, p_legal_name text, p_ruc text,
  p_contact_phone text, p_address_line text, p_district text,
  p_lat double precision, p_lng double precision, p_description text default ''
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_active_user();
  v_id uuid := gen_random_uuid();
  v_slug text;
begin
  perform 1 from public.users where id = v_user for update;
  if (select count(*) from public.merchant_members
      where user_id = v_user and member_role = 'owner') >= 5 then
    raise exception 'Alcanzaste el máximo de negocios por cuenta' using errcode = 'PT422';
  end if;
  if not exists (select 1 from public.categories where id = p_category_id and is_active) then
    raise exception 'Elige una categoría válida' using errcode = 'PT422';
  end if;
  if exists (select 1 from public.merchant_business_details where ruc = p_ruc) then
    raise exception 'Ese RUC ya está registrado' using errcode = 'PT409';
  end if;
  v_slug := trim(both '-' from regexp_replace(
    translate(lower(btrim(p_name)), 'áéíóúüñ', 'aeiouun'), '[^a-z0-9]+', '-', 'g'))
    || '-' || left(v_id::text, 8);
  insert into public.merchants (id, category_id, name, slug, description)
  values (v_id, p_category_id, btrim(p_name), ltrim(v_slug, '-'), left(btrim(p_description), 500));
  insert into public.merchant_business_details
    (merchant_id, legal_name, ruc, contact_email, contact_phone, commission_bps)
  values (v_id, btrim(p_legal_name), p_ruc,
    (select email from public.users where id = v_user), p_contact_phone,
    (select (value #>> '{}')::integer from public.platform_settings
     where key = 'default_commission_bps'));
  insert into public.merchant_members (merchant_id, user_id, member_role)
  values (v_id, v_user, 'owner');
  insert into public.merchant_branches (merchant_id, name, address_line, district, phone, location)
  values (v_id, 'Principal', btrim(p_address_line), btrim(p_district), p_contact_phone,
          private.peru_point(p_lat, p_lng));
  insert into public.user_roles (user_id, role_code) values (v_user, 'merchant')
  on conflict do nothing;
  return v_id;
end $$;

-- Alta de repartidores ------------------------------------------------------------
create function public.register_courier(
  p_document_type text, p_document_number text, p_vehicle_type public.vehicle_type,
  p_vehicle_plate text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_active_user();
  v_number text := upper(btrim(p_document_number));
  v_plate text := case when p_vehicle_type in ('motorcycle', 'car')
    then nullif(upper(btrim(p_vehicle_plate)), '') end;
begin
  if (p_document_type = 'DNI' and v_number !~ '^[0-9]{8}$')
     or (p_document_type <> 'DNI' and v_number !~ '^[A-Z0-9]{6,15}$') then
    raise exception 'Revisa el número de documento' using errcode = 'PT422';
  end if;
  if p_vehicle_type in ('motorcycle', 'car') and v_plate is null then
    raise exception 'Ingresa la placa del vehículo' using errcode = 'PT422';
  end if;
  if exists (select 1 from public.couriers where document_type = p_document_type
             and document_number = v_number and user_id <> v_user) then
    raise exception 'Ese documento ya está registrado' using errcode = 'PT409';
  end if;
  insert into public.couriers
    (user_id, document_type, document_number, vehicle_type, vehicle_plate)
  values (v_user, p_document_type, v_number, p_vehicle_type, v_plate)
  on conflict (user_id) do update set document_type = excluded.document_type,
    document_number = excluded.document_number, vehicle_type = excluded.vehicle_type,
    vehicle_plate = excluded.vehicle_plate, status = 'pending', review_note = null
  where couriers.status in ('pending', 'rejected');
  if not found then
    raise exception 'Tu cuenta de repartidor ya fue revisada; escribe a soporte para cambiarla'
      using errcode = 'PT409';
  end if;
  insert into public.couriers_availability (courier_id) values (v_user) on conflict do nothing;
  insert into public.user_roles (user_id, role_code) values (v_user, 'courier')
  on conflict do nothing;
end $$;

-- Documentos: el archivo se sube antes a Storage; aquí se registra para revisión. ----
create unique index courier_documents_current on public.courier_documents (courier_id, kind)
  where status in ('pending', 'approved');
create unique index merchant_documents_current on public.merchant_documents (merchant_id, kind)
  where status in ('pending', 'approved');
alter table public.merchant_documents add constraint merchant_documents_kind check
  (kind in ('ruc_record', 'operating_license', 'owner_identity', 'health_certificate'));

create function private.require_uploaded_file(p_owner uuid, p_path text) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if split_part(p_path, '/', 1) <> p_owner::text or not exists (
    select 1 from storage.objects where bucket_id = 'documents' and name = p_path) then
    raise exception 'No encontramos el archivo subido' using errcode = 'PT422';
  end if;
end $$;

create function public.submit_courier_document(p_kind text, p_path text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := private.require_active_user(); v_id uuid;
begin
  perform private.require_uploaded_file(v_user, p_path);
  perform 1 from public.couriers where user_id = v_user for update;
  if not found then
    raise exception 'Completa primero tus datos de repartidor' using errcode = 'PT409';
  end if;
  update public.courier_documents set status = 'rejected', rejection_reason = 'Reemplazado'
  where courier_id = v_user and kind = p_kind and status = 'pending';
  insert into public.courier_documents (courier_id, kind, storage_path)
  values (v_user, p_kind, p_path) returning id into v_id;
  return v_id;
exception when unique_violation then
  raise exception 'Ese documento ya fue aprobado' using errcode = 'PT409';
end $$;

create function public.submit_merchant_document(p_merchant_id uuid, p_kind text, p_path text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform private.require_active_user();
  if not private.is_merchant_member(p_merchant_id, '{owner}') then
    raise exception 'Negocio no encontrado' using errcode = 'PT404';
  end if;
  perform private.require_uploaded_file(p_merchant_id, p_path);
  perform 1 from public.merchants where id = p_merchant_id for update;
  update public.merchant_documents set status = 'rejected', rejection_reason = 'Reemplazado'
  where merchant_id = p_merchant_id and kind = p_kind and status = 'pending';
  insert into public.merchant_documents (merchant_id, kind, storage_path)
  values (p_merchant_id, p_kind, p_path) returning id into v_id;
  return v_id;
exception when unique_violation then
  raise exception 'Ese documento ya fue aprobado' using errcode = 'PT409';
end $$;

-- Revisión administrativa -----------------------------------------------------------
create trigger merchant_documents_audit after update or delete on public.merchant_documents
  for each row execute function private.audit_row('id');

create function public.review_document(
  p_kind text, p_id uuid, p_approved boolean, p_reason text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_status public.review_status := case when p_approved then 'approved' else 'rejected' end;
  v_reason text := nullif(btrim(p_reason), '');
begin
  perform private.require_admin();
  if not p_approved and v_reason is null then
    raise exception 'Indica el motivo del rechazo' using errcode = 'PT422';
  end if;
  if p_kind = 'courier' then
    update public.courier_documents set status = v_status, reviewed_by = auth.uid(),
      rejection_reason = case when p_approved then null else v_reason end
    where id = p_id and status = 'pending';
  elsif p_kind = 'merchant' then
    update public.merchant_documents set status = v_status, reviewed_by = auth.uid(),
      rejection_reason = case when p_approved then null else v_reason end
    where id = p_id and status = 'pending';
  else
    raise exception 'Tipo no válido' using errcode = 'PT422';
  end if;
  if not found then
    raise exception 'El documento no está pendiente' using errcode = 'PT409';
  end if;
end $$;

-- Documentos obligatorios que todavía no están aprobados.
create function private.missing_documents(p_kind text, p_id uuid) returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(r.kind), '{}') from (
    select unnest(case
      when p_kind = 'merchant' then array['ruc_record', 'owner_identity']
      when (select vehicle_type from public.couriers where user_id = p_id)
        in ('motorcycle', 'car')
        then array['identity_front', 'identity_back', 'license', 'soat', 'vehicle_card']
      else array['identity_front', 'identity_back'] end) as kind) r
  where not exists (select 1 from public.merchant_documents d where p_kind = 'merchant'
      and d.merchant_id = p_id and d.kind = r.kind and d.status = 'approved')
    and not exists (select 1 from public.courier_documents d where p_kind = 'courier'
      and d.courier_id = p_id and d.kind = r.kind and d.status = 'approved');
$$;

drop function public.review_account(text, uuid, public.review_status);
create function public.review_account(
  p_kind text, p_id uuid, p_status public.review_status, p_note text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare v_note text := nullif(btrim(p_note), '');
begin
  perform private.require_admin();
  if p_kind not in ('merchant', 'courier') then
    raise exception 'Tipo de cuenta no válido' using errcode = 'PT422';
  end if;
  if p_status in ('rejected', 'suspended') and v_note is null then
    raise exception 'Indica el motivo' using errcode = 'PT422';
  end if;
  if p_status = 'approved' and cardinality(private.missing_documents(p_kind, p_id)) > 0 then
    raise exception 'Faltan documentos por aprobar' using errcode = 'PT409';
  end if;
  if p_kind = 'merchant' then
    update public.merchants set status = p_status, review_note = v_note where id = p_id;
  else
    update public.couriers set status = p_status, review_note = v_note where user_id = p_id;
  end if;
  if not found then raise exception 'Cuenta no encontrada' using errcode = 'PT404'; end if;
  if p_kind = 'courier' and p_status <> 'approved' then
    update public.couriers_availability set is_online = false where courier_id = p_id;
  end if;
end $$;

create or replace function public.set_user_status(p_user uuid, p_status public.account_status)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  if p_user = auth.uid() then
    raise exception 'No puedes cambiar el estado de tu propia cuenta' using errcode = 'PT409';
  end if;
  if p_status = 'deleted' then
    raise exception 'Solo la propia persona puede eliminar su cuenta' using errcode = 'PT409';
  end if;
  update public.users set status = p_status where id = p_user and status <> 'deleted';
  if not found then raise exception 'Usuario no encontrado' using errcode = 'PT404'; end if;
  if p_status = 'suspended' then
    update public.couriers_availability set is_online = false where courier_id = p_user;
  end if;
end $$;

-- Eliminación de cuenta ----------------------------------------------------------------
-- Archivos personales por borrar. Storage no permite borrarlos con SQL: los eliminará una
-- tarea del servidor con la clave secreta.
create table public.file_deletions (
  id bigint generated always as identity primary key,
  bucket_id text not null,
  path text not null,
  requested_at timestamptz not null default now(),
  deleted_at timestamptz
);
alter table public.file_deletions enable row level security;
revoke all on public.file_deletions from anon, authenticated;
grant all on public.file_deletions to service_role;

create function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := private.require_active_user();
begin
  if private.has_role('admin', 'support', 'finance') then
    raise exception 'Una cuenta del equipo de RABIT debe perder antes sus roles'
      using errcode = 'PT409';
  end if;
  if exists (select 1 from public.orders where (customer_id = v_user or courier_id = v_user)
             and status not in ('delivered', 'cancelled')) then
    raise exception 'Tienes un pedido en curso' using errcode = 'PT409';
  end if;
  if exists (select 1 from public.merchant_members where user_id = v_user
             and member_role = 'owner') then
    raise exception 'Eres dueño de un negocio; escribe a soporte para cerrarlo antes'
      using errcode = 'PT409';
  end if;

  insert into public.file_deletions (bucket_id, path)
  select bucket_id, name from storage.objects
  where bucket_id in ('documents', 'public-media') and split_part(name, '/', 1) = v_user::text;

  delete from public.addresses where user_id = v_user;
  delete from public.push_tokens where user_id = v_user;
  delete from public.favorites where user_id = v_user;
  delete from public.notifications where user_id = v_user;
  delete from public.merchant_members where user_id = v_user;
  delete from public.payout_accounts where courier_id = v_user;
  delete from public.courier_documents where courier_id = v_user;
  delete from public.courier_locations where courier_id = v_user;
  delete from public.couriers_availability where courier_id = v_user;
  update public.couriers set status = 'suspended', review_note = 'Cuenta eliminada',
    document_number = 'ELIMINADO-' || v_user, vehicle_plate =
      case when vehicle_plate is not null then 'ELIMINADA' end, photo_path = null
  where user_id = v_user;
  update public.order_delivery_details set recipient_name = 'Cuenta eliminada',
    recipient_phone = '', address_line = 'Eliminada', address_reference = null
  where order_id in (select id from public.orders where customer_id = v_user);
  update public.profiles set full_name = 'Cuenta eliminada', contact_phone = null,
    avatar_path = null, marketing_opt_in = false where user_id = v_user;
  delete from public.user_roles where user_id = v_user;

  -- Libera el correo y bloquea el ingreso. El trigger actualiza public.users.
  update auth.users set email = v_user || '@eliminado.invalid', phone = null,
    encrypted_password = '', raw_user_meta_data = '{}', banned_until = now() + interval '100 years'
  where id = v_user;
  delete from auth.identities where user_id = v_user;
  delete from auth.sessions where user_id = v_user;
  update public.users set status = 'deleted' where id = v_user;

  -- La auditoría conserva quién y cuándo, sin los datos personales.
  update public.audit_logs set before_data = null, after_data = null
  where (entity in ('users', 'user_roles', 'couriers', 'merchant_members')
         and entity_id = v_user::text)
     or (entity = 'merchant_members' and coalesce(before_data, after_data) ->> 'user_id' = v_user::text)
     or (entity = 'courier_documents'
         and coalesce(before_data, after_data) ->> 'courier_id' = v_user::text);
end $$;

-- Permisos -------------------------------------------------------------------------------
revoke execute on all functions in schema public from public, anon;
revoke execute on function
  private.require_active_user(), private.require_admin(),
  private.peru_point(double precision, double precision),
  private.require_uploaded_file(uuid, text), private.missing_documents(text, uuid)
  from public, anon, authenticated;
grant execute on function
  public.save_address(text, text, text, double precision, double precision, text, boolean, uuid),
  public.delete_address(uuid),
  public.register_merchant(text, uuid, text, text, text, text, text, double precision,
    double precision, text),
  public.register_courier(text, text, public.vehicle_type, text),
  public.submit_courier_document(text, text),
  public.submit_merchant_document(uuid, text, text),
  public.review_document(text, uuid, boolean, text),
  public.review_account(text, uuid, public.review_status, text),
  public.delete_account()
  to authenticated;
