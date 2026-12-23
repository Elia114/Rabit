-- Datos de demostración, SOLO para desarrollo local. Personas y negocios ficticios.
-- Todas las cuentas usan la contraseña: RabitDemo2026!
-- No ejecutar en producción.

create temporary table demo_users (id uuid, email text, full_name text, role text);
insert into demo_users values
  ('00000000-0000-4000-8000-000000000001', 'admin@rabit.test', 'Admin Demo', 'admin'),
  ('00000000-0000-4000-8000-000000000002', 'cliente@rabit.test', 'Cliente Demo', null),
  ('00000000-0000-4000-8000-000000000003', 'cliente2@rabit.test', 'Cliente Dos', null),
  ('00000000-0000-4000-8000-000000000004', 'negocio@rabit.test', 'Negocio Demo', 'merchant'),
  ('00000000-0000-4000-8000-000000000005', 'negocio2@rabit.test', 'Negocio Dos', 'merchant'),
  ('00000000-0000-4000-8000-000000000006', 'repartidor@rabit.test', 'Repartidor Demo', 'courier'),
  ('00000000-0000-4000-8000-000000000007', 'repartidor2@rabit.test', 'Repartidor Dos', 'courier'),
  ('00000000-0000-4000-8000-000000000008', 'soporte@rabit.test', 'Soporte Demo', 'support');

insert into auth.users (instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new)
select '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email,
  extensions.crypt('RabitDemo2026!', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', full_name),
  now(), now(), '', '', '', ''
from demo_users;
insert into auth.identities (id, user_id, provider_id, provider, identity_data,
  last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), id, id::text, 'email',
  jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true), now(), now(), now()
from demo_users;
insert into public.user_roles (user_id, role_code)
select id, role from demo_users where role is not null;

insert into public.categories (slug, name, icon, sort_order) values
  ('restaurantes', 'Restaurantes', 'utensils', 1),
  ('pollerias', 'Pollerías', 'drumstick', 2),
  ('pizzerias', 'Pizzerías', 'pizza', 3),
  ('hamburgueserias', 'Hamburgueserías', 'burger', 4),
  ('chifas', 'Chifas', 'noodles', 5),
  ('supermercados', 'Supermercados', 'cart', 6),
  ('minimarkets', 'Minimarkets', 'store', 7),
  ('farmacias', 'Farmacias', 'pill', 8),
  ('panaderias', 'Panaderías', 'bread', 9),
  ('pastelerias', 'Pastelerías', 'cake', 10),
  ('florerias', 'Florerías', 'flower', 11),
  ('mascotas', 'Tiendas de mascotas', 'paw', 12),
  ('encomiendas', 'Encomiendas y mensajería', 'package', 13);

insert into public.merchants (id, category_id, name, slug, description, status)
select v.id::uuid, c.id, v.name, v.slug, v.description, v.status::public.review_status
from (values
  ('10000000-0000-4000-8000-000000000001', 'pollerias', 'La Brasa Demo', 'la-brasa-demo',
   'Pollo a la brasa y guarniciones', 'approved'),
  ('10000000-0000-4000-8000-000000000002', 'hamburgueserias', 'Burger Demo', 'burger-demo',
   'Hamburguesas artesanales', 'approved'),
  ('10000000-0000-4000-8000-000000000003', 'farmacias', 'Farmacia Pendiente Demo',
   'farmacia-pendiente-demo', 'En revisión: no debe verse en público', 'pending')
) v (id, category, name, slug, description, status)
join public.categories c on c.slug = v.category;

insert into public.merchant_business_details (merchant_id, legal_name, ruc, commission_bps) values
  ('10000000-0000-4000-8000-000000000001', 'La Brasa Demo S.A.C.', '20000000001', 1500),
  ('10000000-0000-4000-8000-000000000002', 'Burger Demo S.A.C.', '20000000002', 1800),
  ('10000000-0000-4000-8000-000000000003', 'Farmacia Demo S.A.C.', '20000000003', 1200);
insert into public.merchant_members (merchant_id, user_id, member_role) values
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000004', 'owner'),
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000005', 'owner');

insert into public.merchant_branches
  (id, merchant_id, name, address_line, district, location) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001',
   'Miraflores', 'Dirección de demostración 100', 'Miraflores',
   extensions.st_point(-77.0300, -12.1200)::extensions.geography),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002',
   'San Isidro', 'Dirección de demostración 200', 'San Isidro',
   extensions.st_point(-77.0365, -12.0980)::extensions.geography);
insert into public.merchant_hours (branch_id, weekday, opens_at, closes_at)
select b.id, d, '11:00', '23:00' from public.merchant_branches b, generate_series(0, 6) d;

insert into public.products
  (id, merchant_id, section, name, description, price_cents, promo_price_cents) values
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001',
   'Pollos', '1/4 de pollo a la brasa', 'Con papas fritas y ensalada', 2290, null),
  ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001',
   'Pollos', 'Pollo entero familiar', 'Con papas, ensalada y cremas', 7490, 6990),
  ('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002',
   'Hamburguesas', 'Hamburguesa especial', 'Con queso, lechuga y salsa de la casa', 1890, null);
insert into public.product_variants (product_id, name, price_cents, sort_order) values
  ('30000000-0000-4000-8000-000000000003', 'Simple', 1890, 1),
  ('30000000-0000-4000-8000-000000000003', 'Doble carne', 2590, 2);
insert into public.product_addons (product_id, name, price_cents, sort_order) values
  ('30000000-0000-4000-8000-000000000003', 'Papas fritas', 500, 1),
  ('30000000-0000-4000-8000-000000000003', 'Gaseosa', 350, 2);
insert into public.inventory (merchant_id, branch_id, product_id)
select p.merchant_id, b.id, p.id
from public.products p join public.merchant_branches b on b.merchant_id = p.merchant_id;

insert into public.delivery_zones (id, name, area) values
  ('40000000-0000-4000-8000-000000000001', 'Lima Moderna (demo)',
   extensions.st_multi(extensions.st_makeenvelope(-77.07, -12.15, -76.97, -12.08, 4326))
     ::extensions.geography);
insert into public.delivery_rates (zone_id, base_fee_cents, included_m, per_km_cents,
  max_distance_m, courier_share_bps) values
  (null, 500, 2000, 120, 10000, 8000),
  ('40000000-0000-4000-8000-000000000001', 400, 2000, 100, 8000, 8000);
insert into public.coupons (code, kind, value, min_subtotal_cents, max_discount_cents) values
  ('RABIT10', 'percentage', 1000, 3000, 1000);
insert into public.promotions (title, subtitle) values
  ('¡Tu antojo llega volando!', 'Promoción de demostración');

insert into public.couriers
  (user_id, status, document_number, vehicle_type, vehicle_plate, zone_id) values
  ('00000000-0000-4000-8000-000000000006', 'approved', '00000001', 'motorcycle', 'DEMO-01',
   '40000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000007', 'approved', '00000002', 'bicycle', null,
   '40000000-0000-4000-8000-000000000001');
insert into public.couriers_availability (courier_id)
select user_id from public.couriers;
insert into public.addresses (user_id, label, line, district, location, is_default) values
  ('00000000-0000-4000-8000-000000000002', 'Casa', 'Dirección de demostración 300',
   'Miraflores', extensions.st_point(-77.0250, -12.1150)::extensions.geography, true);

drop table demo_users;
