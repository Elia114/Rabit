-- RABIT 02 · Usuarios, roles, direcciones y auditoría.

create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  phone text,
  status public.account_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  user_id uuid primary key references public.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  avatar_path text,
  locale text not null default 'es-PE',
  marketing_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.roles (
  code text primary key,
  name text not null,
  description text not null default ''
);
insert into public.roles (code, name, description) values
  ('customer', 'Cliente', 'Realiza pedidos'),
  ('courier', 'Repartidor', 'Entrega pedidos'),
  ('merchant', 'Negocio', 'Administra uno o más establecimientos'),
  ('support', 'Soporte', 'Atiende pedidos, incidencias y reclamos'),
  ('finance', 'Finanzas', 'Gestiona comisiones, liquidaciones y reembolsos'),
  ('admin', 'Administrador', 'Control total de la plataforma');

create table public.user_roles (
  user_id uuid not null references public.users (id) on delete cascade,
  role_code text not null references public.roles (code),
  granted_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, role_code)
);
create index user_roles_role_idx on public.user_roles (role_code);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  label text not null default 'Casa' check (char_length(label) <= 40),
  line text not null check (char_length(line) between 5 and 200),
  reference text check (char_length(reference) <= 200),
  district text not null,
  city text not null default 'Lima',
  location extensions.geography (point, 4326) not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index addresses_user_idx on public.addresses (user_id);
create unique index addresses_one_default on public.addresses (user_id) where is_default;

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_entity_idx on public.audit_logs (entity, entity_id, created_at desc);
create index audit_logs_actor_idx on public.audit_logs (actor_id, created_at desc);

-- Registro genérico de cambios. El argumento del trigger es la columna identificadora.
create function private.audit_row() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_before jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_after jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
begin
  if tg_op = 'UPDATE' and v_before - 'updated_at' = v_after - 'updated_at' then
    return null;
  end if;
  insert into public.audit_logs (actor_id, action, entity, entity_id, before_data, after_data)
  values (auth.uid(), lower(tg_op), tg_table_name,
          coalesce(v_after, v_before) ->> tg_argv[0], v_before, v_after);
  return null;
end $$;

create trigger users_audit after update on public.users
  for each row execute function private.audit_row('id');
create trigger user_roles_audit after insert or update or delete on public.user_roles
  for each row execute function private.audit_row('user_id');

-- Alta automática. El rol inicial siempre es "customer": nunca se confía en los metadatos
-- enviados por el dispositivo para asignar privilegios.
create function private.handle_new_auth_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.users (id, email, phone) values (new.id, new.email, new.phone);
  insert into public.profiles (user_id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120));
  insert into public.user_roles (user_id, role_code) values (new.id, 'customer');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_auth_user();

create function private.sync_auth_contact() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.users set email = new.email, phone = new.phone where id = new.id;
  return new;
end $$;
create trigger on_auth_user_contact_changed after update of email, phone on auth.users
  for each row execute function private.sync_auth_contact();

-- Una cuenta suspendida pierde todos sus roles efectivos de inmediato.
create function private.has_role(variadic p_roles text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_roles ur join public.users u on u.id = ur.user_id
    where ur.user_id = auth.uid() and u.status = 'active' and ur.role_code = any (p_roles)
  );
$$;
