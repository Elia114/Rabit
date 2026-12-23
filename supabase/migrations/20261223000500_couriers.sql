-- RABIT 05 · Repartidores.

create table public.couriers (
  user_id uuid primary key references public.users (id) on delete cascade,
  status public.review_status not null default 'pending',
  document_type text not null default 'DNI' check (document_type in ('DNI', 'CE', 'PASSPORT')),
  document_number text not null,
  vehicle_type public.vehicle_type not null,
  vehicle_plate text,
  photo_path text,
  zone_id uuid references public.delivery_zones (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (document_type, document_number),
  check (vehicle_type in ('walking', 'bicycle') or vehicle_plate is not null)
);

create table public.courier_documents (
  id uuid primary key default gen_random_uuid(),
  courier_id uuid not null references public.couriers (user_id) on delete cascade,
  kind text not null check (kind in
    ('identity_front', 'identity_back', 'license', 'soat', 'vehicle_card', 'background_check')),
  storage_path text not null,
  status public.review_status not null default 'pending',
  rejection_reason text,
  expires_on date,
  reviewed_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index courier_documents_courier_idx on public.courier_documents (courier_id);

create table public.couriers_availability (
  courier_id uuid primary key references public.couriers (user_id) on delete cascade,
  is_online boolean not null default false,
  last_location extensions.geography (point, 4326),
  last_seen_at timestamptz,
  updated_at timestamptz not null default now()
);
create index couriers_availability_location_idx on public.couriers_availability
  using gist (last_location) where is_online;

-- Cuentas de liquidación de repartidores o negocios (nunca datos de tarjetas).
create table public.payout_accounts (
  id uuid primary key default gen_random_uuid(),
  courier_id uuid references public.couriers (user_id) on delete cascade,
  merchant_id uuid references public.merchants (id) on delete cascade,
  kind text not null check (kind in ('bank', 'yape', 'plin')),
  bank_name text,
  account_number text not null,
  holder_name text not null,
  created_at timestamptz not null default now(),
  check (num_nonnulls(courier_id, merchant_id) = 1)
);
create index payout_accounts_courier_idx on public.payout_accounts (courier_id);
create index payout_accounts_merchant_idx on public.payout_accounts (merchant_id);

create function private.is_approved_courier() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.couriers c join public.users u on u.id = c.user_id
    where c.user_id = auth.uid() and c.status = 'approved' and u.status = 'active'
  );
$$;

create trigger couriers_audit after insert or update or delete on public.couriers
  for each row execute function private.audit_row('user_id');
create trigger courier_documents_audit after update or delete on public.courier_documents
  for each row execute function private.audit_row('id');
