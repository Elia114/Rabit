-- RABIT 08 · Máquina de estados. Única vía para cambiar el estado de un pedido.

-- Las reglas son datos: (desde, hasta, quién puede, exige motivo).
create table public.order_status_transitions (
  from_status public.order_status not null,
  to_status public.order_status not null,
  capacity text not null
    check (capacity in ('customer', 'merchant', 'courier', 'support', 'admin', 'system')),
  requires_reason boolean not null default false,
  primary key (from_status, to_status, capacity)
);

insert into public.order_status_transitions values
  ('pending_confirmation', 'confirmed', 'merchant', false),
  ('confirmed', 'preparing', 'merchant', false),
  ('preparing', 'ready_for_pickup', 'merchant', false),
  ('ready_for_pickup', 'courier_assigned', 'system', false),
  ('ready_for_pickup', 'courier_assigned', 'admin', false),
  ('ready_for_pickup', 'courier_assigned', 'support', false),
  ('courier_assigned', 'courier_at_store', 'courier', false),
  ('courier_at_store', 'picked_up', 'courier', false),
  ('picked_up', 'on_the_way', 'courier', false),
  -- El repartidor entrega solo mediante confirm_delivery(), que verifica el código.
  ('on_the_way', 'delivered', 'courier', false),
  ('on_the_way', 'delivered', 'admin', true),
  -- Devolver el pedido a la búsqueda de repartidor.
  ('courier_assigned', 'ready_for_pickup', 'system', true),
  ('courier_assigned', 'ready_for_pickup', 'admin', true),
  ('courier_assigned', 'ready_for_pickup', 'support', true),
  ('courier_at_store', 'ready_for_pickup', 'admin', true),
  ('courier_at_store', 'ready_for_pickup', 'support', true),
  -- Cancelaciones.
  ('pending_confirmation', 'cancelled', 'customer', false),
  ('pending_confirmation', 'cancelled', 'merchant', true),
  ('confirmed', 'cancelled', 'merchant', true),
  ('preparing', 'cancelled', 'merchant', true),
  ('pending_confirmation', 'cancelled', 'system', true),
  ('ready_for_pickup', 'cancelled', 'system', true);

insert into public.order_status_transitions
select s, 'cancelled', c, true
from unnest(enum_range(null::public.order_status)) s, unnest(array['support', 'admin']) c
where s not in ('delivered', 'cancelled');

-- Código de entrega e historial inicial.
create function private.on_order_created() returns trigger
language plpgsql security definer set search_path = '' as $$
declare b bytea := extensions.gen_random_bytes(4);
begin
  insert into public.order_delivery_codes (order_id, code) values (new.id, lpad((
    (get_byte(b, 0)::bigint * 16777216 + get_byte(b, 1) * 65536 + get_byte(b, 2) * 256
      + get_byte(b, 3)) % 10000)::text, 4, '0'));
  insert into public.order_status_history (order_id, to_status, actor_id, actor_capacity)
  values (new.id, new.status, auth.uid(),
          case when auth.uid() = new.customer_id then 'customer' else 'system' end);
  return null;
end $$;
create trigger order_created after insert on public.orders
  for each row execute function private.on_order_created();

-- Defensa final: se ejecuta incluso con service_role o SQL directo.
create function private.guard_order_update() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_capacity text := coalesce(nullif(current_setting('rabit.capacity', true), ''), 'system');
  v_reason text := nullif(btrim(current_setting('rabit.reason', true)), '');
  v_rule public.order_status_transitions;
begin
  if new.customer_id <> old.customer_id or new.merchant_id <> old.merchant_id
     or new.branch_id <> old.branch_id or new.idempotency_key <> old.idempotency_key then
    raise exception 'La identidad de un pedido no puede modificarse' using errcode = 'PT409';
  end if;
  if new.status = old.status then return new; end if;

  select * into v_rule from public.order_status_transitions
  where from_status = old.status and to_status = new.status and capacity = v_capacity;
  if not found then
    raise exception 'Transición no permitida: % → % (%)', old.status, new.status, v_capacity
      using errcode = 'PT409';
  end if;
  if v_rule.requires_reason and v_reason is null then
    raise exception 'Este cambio exige un motivo' using errcode = 'PT422';
  end if;
  if new.status in ('confirmed', 'delivered') and new.payment_method <> 'cash'
     and new.payment_status not in ('authorized', 'paid') then
    raise exception 'El pago del pedido no está autorizado' using errcode = 'PT409';
  end if;
  if new.status = 'ready_for_pickup' and old.courier_id is not null then
    new.courier_id := null;
    update public.delivery_assignments set status = 'cancelled'
    where order_id = new.id and status = 'accepted';
  end if;

  insert into public.order_status_history
    (order_id, from_status, to_status, actor_id, actor_capacity, reason)
  values (new.id, old.status, new.status, auth.uid(), v_capacity, v_reason);
  return new;
end $$;
create trigger guard_order_update before update on public.orders
  for each row execute function private.guard_order_update();

create function private.order_capacities(p_order public.orders) returns text[]
language sql stable security definer set search_path = '' as $$
  select array_remove(array[
    case when private.has_role('admin') then 'admin' end,
    case when private.has_role('support') then 'support' end,
    case when private.is_merchant_member(p_order.merchant_id) then 'merchant' end,
    case when p_order.courier_id = auth.uid() and private.is_approved_courier()
      then 'courier' end,
    case when p_order.customer_id = auth.uid() and private.has_role('customer')
      then 'customer' end,
    case when auth.role() = 'service_role' then 'system' end
  ], null);
$$;

create function private.apply_transition(
  p_order uuid, p_to public.order_status, p_capacity text, p_reason text
) returns public.orders
language plpgsql security definer set search_path = '' as $$
declare v_order public.orders;
begin
  perform set_config('rabit.capacity', p_capacity, true);
  perform set_config('rabit.reason', coalesce(p_reason, ''), true);
  update public.orders set status = p_to where id = p_order returning * into v_order;
  perform set_config('rabit.capacity', '', true);
  perform set_config('rabit.reason', '', true);
  return v_order;
end $$;

-- RPC pública. Repetir la misma llamada es seguro (idempotente).
create function public.transition_order(
  p_order_id uuid, p_to public.order_status, p_reason text default null
) returns public.orders
language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders;
  v_capacities text[];
  v_capacity text;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  v_capacities := private.order_capacities(v_order);
  if v_order.id is null or cardinality(v_capacities) = 0 then
    raise exception 'Pedido no encontrado' using errcode = 'PT404';
  end if;
  if v_order.status = p_to then return v_order; end if;

  select t.capacity into v_capacity from public.order_status_transitions t
  where t.from_status = v_order.status and t.to_status = p_to
    and t.capacity = any (v_capacities)
    and not (t.capacity = 'courier' and p_to = 'delivered')
  order by t.requires_reason, array_position(v_capacities, t.capacity) limit 1;
  if v_capacity is null then
    raise exception 'Transición no permitida: % → %', v_order.status, p_to
      using errcode = 'PT409';
  end if;
  return private.apply_transition(p_order_id, p_to, v_capacity, p_reason);
end $$;

-- Devuelve el resultado en vez de lanzar un error para que el intento fallido quede guardado.
create function public.confirm_delivery(p_order_id uuid, p_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders;
  v_code public.order_delivery_codes;
  v_max integer;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if v_order.id is null or v_order.courier_id is distinct from auth.uid()
     or not private.is_approved_courier() then
    raise exception 'Pedido no encontrado' using errcode = 'PT404';
  end if;
  if v_order.status = 'delivered' then return 'delivered'; end if;
  if v_order.status <> 'on_the_way' then
    raise exception 'El pedido todavía no está en camino' using errcode = 'PT409';
  end if;
  select (value #>> '{}')::integer into v_max from public.platform_settings
  where key = 'delivery_code_max_attempts';
  select * into v_code from public.order_delivery_codes where order_id = p_order_id for update;
  if v_code.failed_attempts >= coalesce(v_max, 5) then return 'locked'; end if;
  if v_code.code is distinct from p_code then
    update public.order_delivery_codes set failed_attempts = failed_attempts + 1
    where order_id = p_order_id;
    return 'invalid_code';
  end if;
  perform private.apply_transition(p_order_id, 'delivered', 'courier', null);
  return 'delivered';
end $$;

-- Estados de pago: máquina separada, resumida en orders.payment_status.
create function private.guard_payment() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.order_id <> old.order_id or new.amount_cents <> old.amount_cents then
      raise exception 'Un pago no puede cambiar de pedido ni de importe' using errcode = 'PT409';
    end if;
    if new.status <> old.status and (old.status, new.status) not in (
      ('pending', 'authorized'), ('pending', 'paid'), ('pending', 'failed'),
      ('authorized', 'paid'), ('authorized', 'failed'), ('paid', 'refunded')
    ) then
      raise exception 'Transición de pago no permitida: % → %', old.status, new.status
        using errcode = 'PT409';
    end if;
  elsif new.amount_cents <> (select total_cents from public.orders where id = new.order_id) then
    raise exception 'El importe del pago no coincide con el pedido' using errcode = 'PT409';
  end if;
  update public.orders set payment_status = new.status
  where id = new.order_id and payment_status <> new.status;
  return new;
end $$;
create trigger guard_payment before insert or update on public.payments
  for each row execute function private.guard_payment();

-- Administración de cuentas.
create function public.set_user_status(p_user uuid, p_status public.account_status)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('admin') then
    raise exception 'No autorizado' using errcode = 'PT403';
  end if;
  if p_user = auth.uid() then
    raise exception 'No puedes cambiar el estado de tu propia cuenta' using errcode = 'PT409';
  end if;
  update public.users set status = p_status where id = p_user;
  if not found then raise exception 'Usuario no encontrado' using errcode = 'PT404'; end if;
end $$;

create function public.set_user_role(p_user uuid, p_role text, p_granted boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('admin') then
    raise exception 'No autorizado' using errcode = 'PT403';
  end if;
  if p_user = auth.uid() and p_role = 'admin' and not p_granted then
    raise exception 'No puedes quitarte el rol de administrador' using errcode = 'PT409';
  end if;
  if p_granted then
    insert into public.user_roles (user_id, role_code, granted_by)
    values (p_user, p_role, auth.uid()) on conflict do nothing;
  else
    delete from public.user_roles where user_id = p_user and role_code = p_role;
  end if;
end $$;

create function public.review_account(p_kind text, p_id uuid, p_status public.review_status)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role('admin') then
    raise exception 'No autorizado' using errcode = 'PT403';
  end if;
  if p_kind = 'merchant' then
    update public.merchants set status = p_status where id = p_id;
  elsif p_kind = 'courier' then
    update public.couriers set status = p_status where user_id = p_id;
  else
    raise exception 'Tipo de cuenta no válido' using errcode = 'PT422';
  end if;
  if not found then raise exception 'Cuenta no encontrada' using errcode = 'PT404'; end if;
end $$;
