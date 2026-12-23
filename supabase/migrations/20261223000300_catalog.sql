-- RABIT 03 · Negocios, sucursales y catálogo.

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories (id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  icon text,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table public.merchants (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id),
  name text not null check (char_length(name) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  description text not null default '',
  logo_path text,
  cover_path text,
  status public.review_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index merchants_category_idx on public.merchants (category_id) where status = 'approved';

-- Datos legales y comerciales: separados porque merchants es de lectura pública.
create table public.merchant_business_details (
  merchant_id uuid primary key references public.merchants (id) on delete cascade,
  legal_name text not null,
  ruc text not null unique check (ruc ~ '^(10|15|16|17|20)[0-9]{9}$'),
  contact_email text,
  contact_phone text,
  commission_bps integer not null check (commission_bps between 0 and 10000),
  updated_at timestamptz not null default now()
);

create table public.merchant_members (
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  member_role public.member_role not null default 'staff',
  created_at timestamptz not null default now(),
  primary key (merchant_id, user_id)
);
create index merchant_members_user_idx on public.merchant_members (user_id);

create table public.merchant_documents (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  kind text not null,
  storage_path text not null,
  status public.review_status not null default 'pending',
  created_at timestamptz not null default now()
);
create index merchant_documents_merchant_idx on public.merchant_documents (merchant_id);

create table public.merchant_branches (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  name text not null,
  address_line text not null,
  district text not null,
  city text not null default 'Lima',
  phone text,
  location extensions.geography (point, 4326) not null,
  delivery_radius_m integer not null default 5000 check (delivery_radius_m between 100 and 50000),
  prep_time_min integer not null default 25 check (prep_time_min between 0 and 240),
  is_active boolean not null default true,
  accepts_orders boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, merchant_id)
);
create index merchant_branches_merchant_idx on public.merchant_branches (merchant_id);
create index merchant_branches_location_idx on public.merchant_branches using gist (location);

-- weekday: 0 = domingo. Si closes_at <= opens_at, el turno termina al día siguiente.
create table public.merchant_hours (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.merchant_branches (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  opens_at time not null,
  closes_at time not null,
  unique (branch_id, weekday, opens_at)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  section text not null default 'General',
  name text not null check (char_length(name) between 2 and 120),
  description text not null default '',
  image_path text,
  price_cents integer not null check (price_cents >= 0),
  promo_price_cents integer check (promo_price_cents >= 0),
  prep_time_min integer check (prep_time_min between 0 and 240),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (promo_price_cents is null or promo_price_cents < price_cents),
  unique (id, merchant_id)
);
create index products_merchant_idx on public.products (merchant_id) where is_active;
create index products_search_idx on public.products
  using gin (to_tsvector('spanish', name || ' ' || description));

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  name text not null,
  price_cents integer not null check (price_cents >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  unique (id, product_id)
);
create index product_variants_product_idx on public.product_variants (product_id);

create table public.product_addons (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  group_name text not null default 'Complementos',
  name text not null,
  price_cents integer not null default 0 check (price_cents >= 0),
  max_quantity smallint not null default 1 check (max_quantity between 1 and 20),
  is_active boolean not null default true,
  sort_order integer not null default 0
);
create index product_addons_product_idx on public.product_addons (product_id);

-- quantity nula = disponible sin control de existencias.
create table public.inventory (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null,
  branch_id uuid not null,
  product_id uuid not null,
  variant_id uuid,
  quantity integer check (quantity >= 0),
  is_available boolean not null default true,
  updated_at timestamptz not null default now(),
  foreign key (branch_id, merchant_id)
    references public.merchant_branches (id, merchant_id) on delete cascade,
  foreign key (product_id, merchant_id)
    references public.products (id, merchant_id) on delete cascade,
  foreign key (variant_id, product_id)
    references public.product_variants (id, product_id) on delete cascade,
  unique nulls not distinct (branch_id, product_id, variant_id)
);
create index inventory_product_idx on public.inventory (product_id);

create function private.is_merchant_member(
  p_merchant uuid, p_roles public.member_role[] default '{owner,manager,staff}'
) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.merchant_members m join public.users u on u.id = m.user_id
    where m.merchant_id = p_merchant and m.user_id = auth.uid()
      and u.status = 'active' and m.member_role = any (p_roles)
  );
$$;
create function private.is_public_merchant(p_merchant uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.merchants where id = p_merchant and status = 'approved');
$$;
create function private.product_merchant(p_product uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select merchant_id from public.products where id = p_product;
$$;
create function private.branch_merchant(p_branch uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select merchant_id from public.merchant_branches where id = p_branch;
$$;

create trigger merchants_audit after insert or update or delete on public.merchants
  for each row execute function private.audit_row('id');
create trigger merchant_details_audit after insert or update or delete
  on public.merchant_business_details
  for each row execute function private.audit_row('merchant_id');
create trigger merchant_members_audit after insert or update or delete on public.merchant_members
  for each row execute function private.audit_row('merchant_id');
