-- RABIT 06 · Pedidos, reparto y pagos.

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity unique,
  customer_id uuid not null references public.users (id) on delete restrict,
  merchant_id uuid not null references public.merchants (id) on delete restrict,
  branch_id uuid not null,
  courier_id uuid references public.couriers (user_id) on delete restrict,
  status public.order_status not null default 'pending_confirmation',
  payment_status public.payment_status not null default 'pending',
  payment_method public.payment_method not null,
  currency char(3) not null default 'PEN' check (currency = 'PEN'),
  subtotal_cents integer not null check (subtotal_cents >= 0),
  delivery_fee_cents integer not null check (delivery_fee_cents >= 0),
  service_fee_cents integer not null check (service_fee_cents >= 0),
  discount_cents integer not null default 0 check (discount_cents >= 0),
  tip_cents integer not null default 0 check (tip_cents >= 0),
  total_cents integer not null check (total_cents >= 0),
  distance_m integer check (distance_m >= 0),
  estimated_prep_min integer check (estimated_prep_min between 0 and 240),
  customer_notes text check (char_length(customer_notes) <= 500),
  -- La app genera una clave por intento de compra; repetirla nunca crea otro pedido.
  idempotency_key uuid not null,
  placed_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (branch_id, merchant_id) references public.merchant_branches (id, merchant_id),
  unique (customer_id, idempotency_key),
  constraint orders_total_matches check (total_cents =
    subtotal_cents + delivery_fee_cents + service_fee_cents + tip_cents - discount_cents),
  constraint orders_courier_required check (courier_id is not null or status not in
    ('courier_assigned', 'courier_at_store', 'picked_up', 'on_the_way', 'delivered'))
);
create index orders_customer_idx on public.orders (customer_id, placed_at desc);
create index orders_merchant_idx on public.orders (merchant_id, status, placed_at desc);
create index orders_branch_idx on public.orders (branch_id);
create index orders_courier_idx on public.orders (courier_id, status);
create index orders_active_idx on public.orders (status, placed_at)
  where status not in ('delivered', 'cancelled');

-- Datos personales de entrega: separados para que el negocio no los reciba.
create table public.order_delivery_details (
  order_id uuid primary key references public.orders (id) on delete cascade,
  recipient_name text not null,
  recipient_phone text not null,
  address_line text not null,
  address_reference text,
  location extensions.geography (point, 4326) not null
);

-- Solo el cliente puede leer el código; el repartidor lo solicita al entregar.
create table public.order_delivery_codes (
  order_id uuid primary key references public.orders (id) on delete cascade,
  code char(4) not null check (code ~ '^[0-9]{4}$'),
  failed_attempts integer not null default 0
);

-- Los nombres y precios son una copia del momento de la compra.
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.product_variants (id) on delete set null,
  product_name text not null,
  variant_name text,
  unit_price_cents integer not null check (unit_price_cents >= 0),
  quantity integer not null check (quantity between 1 and 99),
  notes text check (char_length(notes) <= 300)
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

create table public.order_item_addons (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references public.order_items (id) on delete cascade,
  addon_id uuid references public.product_addons (id) on delete set null,
  addon_name text not null,
  unit_price_cents integer not null check (unit_price_cents >= 0),
  quantity integer not null check (quantity between 1 and 20)
);
create index order_item_addons_item_idx on public.order_item_addons (order_item_id);

create table public.order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  from_status public.order_status,
  to_status public.order_status not null,
  actor_id uuid,
  actor_capacity text not null,
  reason text,
  created_at timestamptz not null default now()
);
create index order_status_history_order_idx on public.order_status_history (order_id, id);

create table public.delivery_assignments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  courier_id uuid not null references public.couriers (user_id) on delete restrict,
  status public.assignment_status not null default 'offered',
  distance_to_store_m integer check (distance_to_store_m >= 0),
  earnings_cents integer not null default 0 check (earnings_cents >= 0),
  tip_cents integer not null default 0 check (tip_cents >= 0),
  bonus_cents integer not null default 0 check (bonus_cents >= 0),
  offered_at timestamptz not null default now(),
  expires_at timestamptz not null,
  responded_at timestamptz,
  check (expires_at > offered_at)
);
-- Garantías de concurrencia: un solo repartidor efectivo y una sola oferta viva por pedido.
create unique index one_courier_per_order on public.delivery_assignments (order_id)
  where status in ('accepted', 'completed');
create unique index one_open_offer_per_order on public.delivery_assignments (order_id)
  where status = 'offered';
create index delivery_assignments_courier_idx
  on public.delivery_assignments (courier_id, status, offered_at desc);
create index delivery_assignments_expiry_idx on public.delivery_assignments (expires_at)
  where status = 'offered';

create table public.delivery_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  courier_id uuid references public.couriers (user_id) on delete set null,
  kind text not null check (kind in ('incident', 'arrival', 'delay', 'note')),
  description text not null default '',
  photo_path text,
  created_at timestamptz not null default now()
);
create index delivery_events_order_idx on public.delivery_events (order_id, id);

create table public.courier_locations (
  id bigint generated always as identity primary key,
  courier_id uuid not null references public.couriers (user_id) on delete cascade,
  order_id uuid not null references public.orders (id) on delete cascade,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  heading real,
  speed_mps real,
  recorded_at timestamptz not null default now()
);
create index courier_locations_order_idx on public.courier_locations (order_id, recorded_at desc);
create index courier_locations_retention_idx on public.courier_locations (recorded_at);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  method public.payment_method not null,
  provider text not null default 'manual',
  environment text not null default 'sandbox' check (environment in ('sandbox', 'live')),
  provider_reference text,
  status public.payment_status not null default 'pending',
  amount_cents integer not null check (amount_cents >= 0),
  failure_reason text,
  idempotency_key uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, provider_reference)
);
create unique index one_live_payment_per_order on public.payments (order_id)
  where status <> 'failed';

-- Cada evento del proveedor se guarda una sola vez, aunque el webhook se reenvíe.
create table public.payment_events (
  id bigint generated always as identity primary key,
  provider text not null,
  event_id text not null,
  payment_id uuid references public.payments (id) on delete set null,
  payload jsonb not null,
  processed_at timestamptz,
  received_at timestamptz not null default now(),
  unique (provider, event_id)
);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments (id) on delete restrict,
  amount_cents integer not null check (amount_cents > 0),
  reason text not null,
  status text not null default 'pending' check (status in ('pending', 'completed', 'failed')),
  provider_reference text,
  requested_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index refunds_payment_idx on public.refunds (payment_id);

create table public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons (id) on delete restrict,
  user_id uuid not null references public.users (id) on delete cascade,
  order_id uuid not null unique references public.orders (id) on delete cascade,
  discount_cents integer not null check (discount_cents >= 0),
  created_at timestamptz not null default now()
);
create index coupon_redemptions_coupon_idx on public.coupon_redemptions (coupon_id, user_id);

create trigger payments_audit after insert or update or delete on public.payments
  for each row execute function private.audit_row('id');
create trigger refunds_audit after insert or update or delete on public.refunds
  for each row execute function private.audit_row('id');
