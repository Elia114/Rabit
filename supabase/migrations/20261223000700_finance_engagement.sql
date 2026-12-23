-- RABIT 07 · Comisiones, liquidaciones, reseñas, mensajes, soporte y puntos.

create table public.merchant_settlements (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants (id) on delete restrict,
  period_start date not null,
  period_end date not null,
  gross_cents integer not null default 0,
  commission_cents integer not null default 0,
  adjustments_cents integer not null default 0,
  net_cents integer generated always as
    (gross_cents - commission_cents + adjustments_cents) stored,
  status public.settlement_status not null default 'open',
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  check (period_end >= period_start),
  unique (merchant_id, period_start, period_end)
);

create table public.commissions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete restrict,
  merchant_id uuid not null references public.merchants (id) on delete restrict,
  rate_bps integer not null check (rate_bps between 0 and 10000),
  base_cents integer not null check (base_cents >= 0),
  amount_cents integer not null check (amount_cents >= 0),
  settlement_id uuid references public.merchant_settlements (id) on delete set null,
  created_at timestamptz not null default now()
);
create index commissions_merchant_idx on public.commissions (merchant_id, created_at desc);
create index commissions_settlement_idx on public.commissions (settlement_id);

create table public.courier_settlements (
  id uuid primary key default gen_random_uuid(),
  courier_id uuid not null references public.couriers (user_id) on delete restrict,
  period_start date not null,
  period_end date not null,
  earnings_cents integer not null default 0,
  tips_cents integer not null default 0,
  bonus_cents integer not null default 0,
  -- Efectivo cobrado al cliente que el repartidor debe rendir a RABIT.
  cash_collected_cents integer not null default 0,
  net_cents integer generated always as
    (earnings_cents + tips_cents + bonus_cents - cash_collected_cents) stored,
  status public.settlement_status not null default 'open',
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  check (period_end >= period_start),
  unique (courier_id, period_start, period_end)
);
alter table public.delivery_assignments add column settlement_id uuid
  references public.courier_settlements (id) on delete set null;
create index delivery_assignments_settlement_idx on public.delivery_assignments (settlement_id);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  author_id uuid not null references public.users (id) on delete cascade,
  target text not null check (target in ('merchant', 'courier')),
  rating smallint not null check (rating between 1 and 5),
  comment text check (char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  unique (order_id, target)
);
create index reviews_author_idx on public.reviews (author_id);

create table public.favorites (
  user_id uuid not null references public.users (id) on delete cascade,
  merchant_id uuid not null references public.merchants (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, merchant_id)
);
create index favorites_merchant_idx on public.favorites (merchant_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  order_id uuid references public.orders (id) on delete cascade,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_order_idx on public.notifications (order_id);

create table public.push_tokens (
  token text primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  platform text not null check (platform in ('android', 'ios')),
  created_at timestamptz not null default now()
);
create index push_tokens_user_idx on public.push_tokens (user_id);

create table public.chat_messages (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  sender_id uuid not null references public.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index chat_messages_order_idx on public.chat_messages (order_id, id);
create index chat_messages_sender_idx on public.chat_messages (sender_id);

create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  order_id uuid references public.orders (id) on delete set null,
  kind text not null check (kind in ('question', 'claim', 'return', 'incident')),
  subject text not null check (char_length(subject) between 3 and 150),
  description text not null check (char_length(description) between 5 and 3000),
  status public.ticket_status not null default 'open',
  assigned_to uuid references public.users (id) on delete set null,
  resolution text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index support_tickets_user_idx on public.support_tickets (user_id);
create index support_tickets_status_idx on public.support_tickets (status, created_at);
create index support_tickets_order_idx on public.support_tickets (order_id);

create table public.loyalty_entries (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  order_id uuid references public.orders (id) on delete set null,
  points integer not null check (points <> 0),
  reason text not null,
  created_at timestamptz not null default now()
);
create index loyalty_entries_user_idx on public.loyalty_entries (user_id, id);

create trigger merchant_settlements_audit after insert or update or delete
  on public.merchant_settlements for each row execute function private.audit_row('id');
create trigger courier_settlements_audit after insert or update or delete
  on public.courier_settlements for each row execute function private.audit_row('id');

-- updated_at automático en todas las tablas que tienen la columna.
do $$
declare t text;
begin
  for t in select table_name from information_schema.columns
           where table_schema = 'public' and column_name = 'updated_at' loop
    execute format('create trigger touch_updated_at before update on public.%I
      for each row execute function private.touch_updated_at()', t);
  end loop;
end $$;
