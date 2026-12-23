-- RABIT 09 · Permisos y Row Level Security. Todo está denegado salvo lo que figura aquí.
-- Los pedidos, pagos, comisiones y liquidaciones no aceptan escrituras desde las apps:
-- solo cambian mediante funciones del servidor.

create function private.can_view_order(p_order uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.orders o where o.id = p_order and (
      o.customer_id = auth.uid() or o.courier_id = auth.uid()
      or private.is_merchant_member(o.merchant_id)
      or private.has_role('admin', 'support', 'finance'))
  );
$$;

-- p_who: 'customer' o 'courier'. p_active limita a pedidos con reparto en curso.
create function private.is_order_party(p_order uuid, p_who text[], p_active boolean)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.orders o where o.id = p_order
      and (('customer' = any (p_who) and o.customer_id = auth.uid())
        or ('courier' = any (p_who) and o.courier_id = auth.uid()
            and private.is_approved_courier()))
      and (not p_active or o.status in
        ('courier_assigned', 'courier_at_store', 'picked_up', 'on_the_way'))
  );
$$;

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;
grant usage, select on all sequences in schema public to service_role;

-- Identidad ---------------------------------------------------------------
grant select on public.users, public.profiles, public.user_roles, public.roles to authenticated;
grant update (full_name, avatar_path, locale, marketing_opt_in) on public.profiles to authenticated;
create policy users_read on public.users for select to authenticated
  using (id = (select auth.uid()) or (select private.has_role('admin', 'support')));
create policy profiles_read on public.profiles for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('admin', 'support')));
create policy profiles_update on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy user_roles_read on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('admin')));
create policy roles_read on public.roles for select to authenticated using (true);

grant select, insert, update, delete on public.addresses to authenticated;
create policy addresses_own on public.addresses for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select on public.audit_logs to authenticated;
create policy audit_read on public.audit_logs for select to authenticated
  using ((select private.has_role('admin')));

-- Catálogo ----------------------------------------------------------------
grant select on public.categories, public.merchants, public.merchant_branches,
  public.merchant_hours, public.products, public.product_variants, public.product_addons,
  public.inventory to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.product_variants,
  public.product_addons, public.inventory, public.merchant_hours, public.merchant_branches
  to authenticated;
grant update (name, description, logo_path, cover_path) on public.merchants to authenticated;

create policy categories_read on public.categories for select to anon, authenticated
  using (is_active or (select private.has_role('admin')));
create policy categories_admin_insert on public.categories for insert to authenticated
  with check ((select private.has_role('admin')));
create policy categories_admin_update on public.categories for update to authenticated
  using ((select private.has_role('admin'))) with check ((select private.has_role('admin')));
create policy categories_admin_delete on public.categories for delete to authenticated
  using ((select private.has_role('admin')));

create policy merchants_read on public.merchants for select to anon, authenticated
  using (status = 'approved' or private.is_merchant_member(id)
    or (select private.has_role('admin', 'support', 'finance')));
create policy merchants_update on public.merchants for update to authenticated
  using (private.is_merchant_member(id, '{owner,manager}') or (select private.has_role('admin')))
  with check (private.is_merchant_member(id, '{owner,manager}')
    or (select private.has_role('admin')));

-- Mismo patrón para las tablas del catálogo: lectura pública si el negocio está aprobado,
-- escritura para dueños, gerentes y administración.
do $$
declare
  r record;
begin
  for r in select * from (values
    ('merchant_branches', 'merchant_id'),
    ('products', 'merchant_id'),
    ('inventory', 'merchant_id'),
    ('merchant_hours', 'private.branch_merchant(branch_id)'),
    ('product_variants', 'private.product_merchant(product_id)'),
    ('product_addons', 'private.product_merchant(product_id)')
  ) v (tbl, merchant) loop
    execute format($f$create policy %1$s_read on public.%1$I for select to anon, authenticated
      using (private.is_public_merchant(%2$s) or private.is_merchant_member(%2$s)
        or (select private.has_role('admin', 'support')))$f$, r.tbl, r.merchant);
    execute format($f$create policy %1$s_insert on public.%1$I for insert to authenticated
      with check (private.is_merchant_member(%2$s, '{owner,manager}')
        or (select private.has_role('admin')))$f$, r.tbl, r.merchant);
    execute format($f$create policy %1$s_update on public.%1$I for update to authenticated
      using (private.is_merchant_member(%2$s, '{owner,manager}')
        or (select private.has_role('admin')))
      with check (private.is_merchant_member(%2$s, '{owner,manager}')
        or (select private.has_role('admin')))$f$, r.tbl, r.merchant);
    execute format($f$create policy %1$s_delete on public.%1$I for delete to authenticated
      using (private.is_merchant_member(%2$s, '{owner,manager}')
        or (select private.has_role('admin')))$f$, r.tbl, r.merchant);
  end loop;
end $$;

grant select on public.merchant_business_details, public.merchant_members,
  public.merchant_documents to authenticated;
create policy merchant_details_read on public.merchant_business_details for select
  to authenticated using (private.is_merchant_member(merchant_id, '{owner,manager}')
    or (select private.has_role('admin', 'finance')));
create policy merchant_members_read on public.merchant_members for select to authenticated
  using (private.is_merchant_member(merchant_id) or (select private.has_role('admin')));
create policy merchant_documents_read on public.merchant_documents for select to authenticated
  using (private.is_merchant_member(merchant_id, '{owner}')
    or (select private.has_role('admin')));

-- Configuración y precios ---------------------------------------------------
grant select on public.platform_settings, public.delivery_zones, public.promotions
  to anon, authenticated;
grant select on public.delivery_rates, public.coupons to authenticated;
grant insert, update, delete on public.platform_settings, public.delivery_zones,
  public.delivery_rates, public.promotions, public.coupons to authenticated;
create policy settings_read on public.platform_settings for select to anon, authenticated
  using (is_public or (select private.has_role('admin', 'finance')));
create policy zones_read on public.delivery_zones for select to anon, authenticated
  using (is_active or (select private.has_role('admin')));
create policy promotions_read on public.promotions for select to anon, authenticated
  using ((is_active and starts_at <= now() and (ends_at is null or ends_at > now()))
    or private.is_merchant_member(merchant_id) or (select private.has_role('admin')));
-- Los cupones se validan en el servidor; nadie puede listar los códigos de otros.
create policy coupons_read on public.coupons for select to authenticated
  using (private.is_merchant_member(merchant_id)
    or (select private.has_role('admin', 'finance')));
create policy rates_read on public.delivery_rates for select to authenticated
  using ((select private.has_role('admin', 'finance')));
do $$
declare t text;
begin
  foreach t in array array['platform_settings', 'delivery_zones', 'delivery_rates',
                           'promotions', 'coupons'] loop
    execute format($f$create policy %1$s_admin on public.%1$I for all to authenticated
      using ((select private.has_role('admin')))
      with check ((select private.has_role('admin')))$f$, t);
  end loop;
end $$;

-- Repartidores --------------------------------------------------------------
grant select on public.couriers, public.courier_documents, public.couriers_availability,
  public.payout_accounts to authenticated;
grant update (is_online, last_location, last_seen_at) on public.couriers_availability
  to authenticated;
create policy couriers_read on public.couriers for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('admin', 'support')));
create policy courier_documents_read on public.courier_documents for select to authenticated
  using (courier_id = (select auth.uid()) or (select private.has_role('admin')));
create policy availability_read on public.couriers_availability for select to authenticated
  using (courier_id = (select auth.uid()) or (select private.has_role('admin', 'support')));
create policy availability_update on public.couriers_availability for update to authenticated
  using (courier_id = (select auth.uid()) and (select private.is_approved_courier()))
  with check (courier_id = (select auth.uid()) and (select private.is_approved_courier()));
create policy payout_read on public.payout_accounts for select to authenticated
  using (courier_id = (select auth.uid()) or private.is_merchant_member(merchant_id, '{owner}')
    or (select private.has_role('admin', 'finance')));

-- Pedidos -------------------------------------------------------------------
grant select on public.orders, public.order_items, public.order_item_addons,
  public.order_status_history, public.order_status_transitions, public.order_delivery_details,
  public.order_delivery_codes, public.delivery_assignments, public.delivery_events,
  public.courier_locations, public.payments, public.refunds, public.coupon_redemptions
  to authenticated;
create policy orders_read on public.orders for select to authenticated
  using (customer_id = (select auth.uid()) or courier_id = (select auth.uid())
    or private.is_merchant_member(merchant_id)
    or (select private.has_role('admin', 'support', 'finance')));
create policy items_read on public.order_items for select to authenticated
  using (private.can_view_order(order_id));
create policy item_addons_read on public.order_item_addons for select to authenticated
  using (exists (select 1 from public.order_items i where i.id = order_item_id));
create policy history_read on public.order_status_history for select to authenticated
  using (private.can_view_order(order_id));
create policy transitions_read on public.order_status_transitions for select to authenticated
  using (true);
-- El repartidor deja de ver la dirección al terminar la entrega.
create policy delivery_details_read on public.order_delivery_details for select to authenticated
  using (private.is_order_party(order_id, '{customer}', false)
    or private.is_order_party(order_id, '{courier}', true)
    or (select private.has_role('admin', 'support')));
create policy delivery_code_read on public.order_delivery_codes for select to authenticated
  using (private.is_order_party(order_id, '{customer}', false));
create policy assignments_read on public.delivery_assignments for select to authenticated
  using (courier_id = (select auth.uid())
    or (select private.has_role('admin', 'support', 'finance')));
create policy events_read on public.delivery_events for select to authenticated
  using (private.is_order_party(order_id, '{customer,courier}', false)
    or (select private.has_role('admin', 'support')));
grant insert (order_id, courier_id, kind, description, photo_path) on public.delivery_events
  to authenticated;
create policy events_insert on public.delivery_events for insert to authenticated
  with check (courier_id = (select auth.uid())
    and private.is_order_party(order_id, '{courier}', true));

-- GPS: el repartidor solo publica con un reparto activo y el cliente solo lo ve entonces.
grant insert (courier_id, order_id, lat, lng, heading, speed_mps) on public.courier_locations
  to authenticated;
create policy locations_insert on public.courier_locations for insert to authenticated
  with check (courier_id = (select auth.uid())
    and private.is_order_party(order_id, '{courier}', true));
create policy locations_read on public.courier_locations for select to authenticated
  using (private.is_order_party(order_id, '{customer,courier}', true)
    or (select private.has_role('admin', 'support')));

create policy payments_read on public.payments for select to authenticated
  using (private.is_order_party(order_id, '{customer}', false)
    or (select private.has_role('admin', 'support', 'finance')));
create policy refunds_read on public.refunds for select to authenticated
  using (exists (select 1 from public.payments p where p.id = payment_id));
create policy redemptions_read on public.coupon_redemptions for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('admin', 'finance')));

-- Finanzas ------------------------------------------------------------------
grant select on public.commissions, public.merchant_settlements, public.courier_settlements,
  public.loyalty_entries to authenticated;
create policy commissions_read on public.commissions for select to authenticated
  using (private.is_merchant_member(merchant_id, '{owner,manager}')
    or (select private.has_role('admin', 'finance')));
create policy merchant_settlements_read on public.merchant_settlements for select
  to authenticated using (private.is_merchant_member(merchant_id, '{owner,manager}')
    or (select private.has_role('admin', 'finance')));
create policy courier_settlements_read on public.courier_settlements for select to authenticated
  using (courier_id = (select auth.uid()) or (select private.has_role('admin', 'finance')));
create policy loyalty_read on public.loyalty_entries for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('admin')));

-- Interacción ---------------------------------------------------------------
grant select on public.reviews, public.favorites, public.notifications, public.push_tokens,
  public.chat_messages, public.support_tickets to authenticated;
grant insert, delete on public.favorites, public.push_tokens to authenticated;
grant insert (order_id, author_id, target, rating, comment) on public.reviews to authenticated;
grant insert (order_id, sender_id, body) on public.chat_messages to authenticated;
grant insert (user_id, order_id, kind, subject, description) on public.support_tickets
  to authenticated;
grant update (status, assigned_to, resolution) on public.support_tickets to authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy reviews_read on public.reviews for select to authenticated
  using (author_id = (select auth.uid())
    or (target = 'merchant' and private.can_view_order(order_id))
    or (select private.has_role('admin', 'support')));
create policy reviews_insert on public.reviews for insert to authenticated
  with check (author_id = (select auth.uid()) and exists (
    select 1 from public.orders o where o.id = order_id
      and o.customer_id = (select auth.uid()) and o.status = 'delivered'));
create policy favorites_own on public.favorites for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy push_tokens_own on public.push_tokens for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notifications_read on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy chat_read on public.chat_messages for select to authenticated
  using (private.is_order_party(order_id, '{customer,courier}', false)
    or (select private.has_role('admin', 'support')));
create policy chat_insert on public.chat_messages for insert to authenticated
  with check (sender_id = (select auth.uid())
    and private.is_order_party(order_id, '{customer,courier}', true));
create policy tickets_read on public.support_tickets for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_role('admin', 'support')));
create policy tickets_insert on public.support_tickets for insert to authenticated
  with check (user_id = (select auth.uid())
    and (order_id is null or private.can_view_order(order_id)));
create policy tickets_update on public.support_tickets for update to authenticated
  using ((select private.has_role('admin', 'support')))
  with check ((select private.has_role('admin', 'support')));

-- Funciones -----------------------------------------------------------------
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function
  public.transition_order(uuid, public.order_status, text),
  public.confirm_delivery(uuid, text),
  public.set_user_status(uuid, public.account_status),
  public.set_user_role(uuid, text, boolean),
  public.review_account(text, uuid, public.review_status)
  to authenticated, service_role;
grant execute on function
  private.has_role(text[]),
  private.is_merchant_member(uuid, public.member_role[]),
  private.is_public_merchant(uuid),
  private.product_merchant(uuid),
  private.branch_merchant(uuid),
  private.is_approved_courier(),
  private.can_view_order(uuid),
  private.is_order_party(uuid, text[], boolean)
  to anon, authenticated, service_role;

-- Tiempo real (Realtime respeta las políticas anteriores) ----------------------
alter publication supabase_realtime add table public.orders, public.delivery_assignments,
  public.courier_locations, public.chat_messages, public.notifications;
