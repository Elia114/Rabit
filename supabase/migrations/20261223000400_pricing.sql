-- RABIT 04 · Zonas, tarifas, configuración, promociones y cupones.
-- Ninguna tarifa ni comisión vive en el código: todo se lee de estas tablas.

create table public.platform_settings (
  key text primary key,
  value jsonb not null,
  description text not null default '',
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.platform_settings (key, value, description, is_public) values
  ('default_commission_bps', '1500', 'Comisión inicial para negocios nuevos (editable)', false),
  ('service_fee_bps', '500', 'Tarifa de servicio sobre el subtotal (editable)', true),
  ('service_fee_max_cents', '500', 'Tope de la tarifa de servicio (editable)', true),
  ('courier_offer_seconds', '45', 'Tiempo para responder una oferta de reparto', false),
  ('courier_search_radius_m', '4000', 'Radio inicial de búsqueda de repartidores', false),
  ('courier_max_active_orders', '1', 'Pedidos simultáneos por repartidor', false),
  ('delivery_code_max_attempts', '5', 'Intentos permitidos del código de entrega', false),
  ('location_retention_days', '30', 'Días de conservación del historial GPS', false);

create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  area extensions.geography (multipolygon, 4326) not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index delivery_zones_area_idx on public.delivery_zones using gist (area);

-- zone_id nulo = tarifa general. Se aplica la fila vigente más específica.
create table public.delivery_rates (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid references public.delivery_zones (id) on delete cascade,
  base_fee_cents integer not null check (base_fee_cents >= 0),
  included_m integer not null default 0 check (included_m >= 0),
  per_km_cents integer not null check (per_km_cents >= 0),
  max_distance_m integer not null check (max_distance_m > 0),
  courier_share_bps integer not null check (courier_share_bps between 0 and 10000),
  valid_from timestamptz not null default now(),
  valid_until timestamptz,
  check (valid_until is null or valid_until > valid_from)
);
create index delivery_rates_zone_idx on public.delivery_rates (zone_id, valid_from desc);

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid references public.merchants (id) on delete cascade,
  title text not null,
  subtitle text not null default '',
  image_path text,
  is_sponsored boolean not null default false,
  sort_order integer not null default 0,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  is_active boolean not null default true,
  check (ends_at is null or ends_at > starts_at)
);
create index promotions_merchant_idx on public.promotions (merchant_id);

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code) and code ~ '^[A-Z0-9]{3,20}$'),
  merchant_id uuid references public.merchants (id) on delete cascade,
  kind public.discount_kind not null,
  value integer not null default 0 check (value >= 0),
  min_subtotal_cents integer not null default 0 check (min_subtotal_cents >= 0),
  max_discount_cents integer check (max_discount_cents > 0),
  max_uses integer check (max_uses > 0),
  max_uses_per_user integer not null default 1 check (max_uses_per_user > 0),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  is_active boolean not null default true,
  check (kind <> 'percentage' or value between 1 and 10000),
  check (kind <> 'fixed' or value > 0)
);
create index coupons_merchant_idx on public.coupons (merchant_id);

create trigger settings_audit after insert or update or delete on public.platform_settings
  for each row execute function private.audit_row('key');
create trigger rates_audit after insert or update or delete on public.delivery_rates
  for each row execute function private.audit_row('id');
create trigger coupons_audit after insert or update or delete on public.coupons
  for each row execute function private.audit_row('id');
