-- RABIT 01 · Extensiones, esquema privado y tipos comunes.
-- Convenciones: dinero en céntimos de sol (integer), porcentajes en puntos básicos
-- (1000 = 10 %), fechas en timestamptz (UTC); la presentación usa America/Lima.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists postgis with schema extensions;

-- Funciones internas. Este esquema NO se expone en la API.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, anon, service_role;
alter default privileges in schema private revoke execute on functions from public;

-- Denegar por defecto: cada tabla o función pública otorga sus permisos de forma explícita.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

create type public.account_status as enum ('active', 'suspended', 'deleted');
create type public.review_status as enum ('pending', 'approved', 'rejected', 'suspended');
create type public.member_role as enum ('owner', 'manager', 'staff');
create type public.vehicle_type as enum ('walking', 'bicycle', 'motorcycle', 'car');
create type public.order_status as enum (
  'pending_confirmation', 'confirmed', 'preparing', 'ready_for_pickup',
  'courier_assigned', 'courier_at_store', 'picked_up', 'on_the_way',
  'delivered', 'cancelled'
);
create type public.payment_status as enum ('pending', 'authorized', 'paid', 'failed', 'refunded');
create type public.payment_method as enum ('cash', 'card', 'yape', 'plin', 'transfer');
create type public.assignment_status as enum (
  'offered', 'accepted', 'rejected', 'expired', 'cancelled', 'completed'
);
create type public.settlement_status as enum ('open', 'approved', 'paid', 'cancelled');
create type public.discount_kind as enum ('percentage', 'fixed', 'free_delivery');
create type public.ticket_status as enum ('open', 'in_progress', 'resolved', 'closed');

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
