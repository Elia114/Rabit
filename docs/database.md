# Base de datos

PostgreSQL 17 con PostGIS, gestionada por Supabase. Las migraciones de `supabase/migrations/` son la
fuente de verdad; estos diagramas se generaron a partir de la base ya migrada.

## Convenciones

- Importes `*_cents` en céntimos de sol y porcentajes `*_bps` en puntos básicos.
- Fechas en UTC (`timestamptz`); las apps las muestran en `America/Lima`.
- `public` es accesible por la API con RLS. `private` contiene funciones internas y no se expone.
- `public.users` extiende `auth.users`, donde Supabase guarda las credenciales.
- Tablas sin relaciones: `platform_settings`, `order_status_transitions`, `audit_logs` y `file_deletions`.

## Diagrama entidad-relación

### Identidad y negocios

```mermaid
erDiagram
  users ||--o{ addresses : "user_id"
  categories |o--o{ categories : "parent_id"
  merchants ||--o{ merchant_branches : "merchant_id"
  merchants ||--o{ merchant_business_details : "merchant_id"
  merchants ||--o{ merchant_documents : "merchant_id"
  merchant_branches ||--o{ merchant_hours : "branch_id"
  merchants ||--o{ merchant_members : "merchant_id"
  users ||--o{ merchant_members : "user_id"
  categories ||--o{ merchants : "category_id"
  users ||--o{ profiles : "user_id"
  roles ||--o{ user_roles : "role_code"
  users |o--o{ user_roles : "granted_by"
  users ||--o{ user_roles : "user_id"
  users {
    uuid id PK, FK
    text email
    text phone
    account_status status
    timestamptz created_at
    timestamptz updated_at
  }
  profiles {
    uuid user_id PK, FK
    text full_name
    text avatar_path
    text locale
    boolean marketing_opt_in
    timestamptz created_at
    timestamptz updated_at
  }
  roles {
    text code PK
    text name
    text description
  }
  user_roles {
    uuid user_id PK, FK
    text role_code PK, FK
    uuid granted_by FK
    timestamptz created_at
  }
  addresses {
    uuid id PK
    uuid user_id FK
    text label
    text line
    text reference
    text district
    text city
    geography location
    boolean is_default
    timestamptz created_at
    timestamptz updated_at
  }
  merchants {
    uuid id PK
    uuid category_id FK
    text name
    text slug
    text description
    text logo_path
    text cover_path
    review_status status
    timestamptz created_at
    timestamptz updated_at
  }
  merchant_business_details {
    uuid merchant_id PK, FK
    text legal_name
    text ruc
    text contact_email
    text contact_phone
    integer commission_bps
    timestamptz updated_at
  }
  merchant_members {
    uuid merchant_id PK, FK
    uuid user_id PK, FK
    member_role member_role
    timestamptz created_at
  }
  merchant_documents {
    uuid id PK
    uuid merchant_id FK
    text kind
    text storage_path
    review_status status
    timestamptz created_at
  }
  merchant_branches {
    uuid id PK
    uuid merchant_id FK
    text name
    text address_line
    text district
    text city
    text phone
    geography location
    integer delivery_radius_m
    integer prep_time_min
    boolean is_active
    boolean accepts_orders
    timestamptz created_at
    timestamptz updated_at
  }
  merchant_hours {
    uuid id PK
    uuid branch_id FK
    smallint weekday
    time opens_at
    time closes_at
  }
  categories {
    uuid id PK
    uuid parent_id FK
    text slug
    text name
    text icon
    integer sort_order
    boolean is_active
  }
```

### Catálogo y precios

```mermaid
erDiagram
  merchants |o--o{ coupons : "merchant_id"
  delivery_zones |o--o{ delivery_rates : "zone_id"
  merchant_branches ||--o{ inventory : "branch_id_merchant_id"
  product_variants |o--o{ inventory : "product_id_variant_id"
  products ||--o{ inventory : "merchant_id_product_id"
  products ||--o{ product_addons : "product_id"
  products ||--o{ product_variants : "product_id"
  merchants ||--o{ products : "merchant_id"
  merchants |o--o{ promotions : "merchant_id"
  products {
    uuid id PK
    uuid merchant_id FK
    text section
    text name
    text description
    text image_path
    integer price_cents
    integer promo_price_cents
    integer prep_time_min
    boolean is_active
    timestamptz created_at
    timestamptz updated_at
  }
  product_variants {
    uuid id PK
    uuid product_id FK
    text name
    integer price_cents
    boolean is_active
    integer sort_order
  }
  product_addons {
    uuid id PK
    uuid product_id FK
    text group_name
    text name
    integer price_cents
    smallint max_quantity
    boolean is_active
    integer sort_order
  }
  inventory {
    uuid id PK
    uuid merchant_id FK
    uuid branch_id FK
    uuid product_id FK
    uuid variant_id FK
    integer quantity
    boolean is_available
    timestamptz updated_at
  }
  promotions {
    uuid id PK
    uuid merchant_id FK
    text title
    text subtitle
    text image_path
    boolean is_sponsored
    integer sort_order
    timestamptz starts_at
    timestamptz ends_at
    boolean is_active
  }
  coupons {
    uuid id PK
    text code
    uuid merchant_id FK
    discount_kind kind
    integer value
    integer min_subtotal_cents
    integer max_discount_cents
    integer max_uses
    integer max_uses_per_user
    timestamptz starts_at
    timestamptz ends_at
    boolean is_active
  }
  delivery_zones {
    uuid id PK
    text name
    geography area
    boolean is_active
    timestamptz created_at
  }
  delivery_rates {
    uuid id PK
    uuid zone_id FK
    integer base_fee_cents
    integer included_m
    integer per_km_cents
    integer max_distance_m
    integer courier_share_bps
    timestamptz valid_from
    timestamptz valid_until
  }
```

### Pedidos y reparto

```mermaid
erDiagram
  couriers ||--o{ courier_documents : "courier_id"
  couriers ||--o{ courier_locations : "courier_id"
  orders ||--o{ courier_locations : "order_id"
  couriers ||--o{ couriers_availability : "courier_id"
  couriers ||--o{ delivery_assignments : "courier_id"
  orders ||--o{ delivery_assignments : "order_id"
  couriers |o--o{ delivery_events : "courier_id"
  orders ||--o{ delivery_events : "order_id"
  orders ||--o{ order_delivery_codes : "order_id"
  orders ||--o{ order_delivery_details : "order_id"
  order_items ||--o{ order_item_addons : "order_item_id"
  orders ||--o{ order_items : "order_id"
  orders ||--o{ order_status_history : "order_id"
  couriers |o--o{ orders : "courier_id"
  orders {
    uuid id PK
    bigint number
    uuid customer_id FK
    uuid merchant_id FK
    uuid branch_id FK
    uuid courier_id FK
    order_status status
    payment_status payment_status
    payment_method payment_method
    character currency
    integer subtotal_cents
    integer delivery_fee_cents
    integer service_fee_cents
    integer discount_cents
    integer tip_cents
    integer total_cents
    integer distance_m
    integer estimated_prep_min
    text customer_notes
    uuid idempotency_key
    timestamptz placed_at
    timestamptz updated_at
  }
  order_items {
    uuid id PK
    uuid order_id FK
    uuid product_id FK
    uuid variant_id FK
    text product_name
    text variant_name
    integer unit_price_cents
    integer quantity
    text notes
  }
  order_item_addons {
    uuid id PK
    uuid order_item_id FK
    uuid addon_id FK
    text addon_name
    integer unit_price_cents
    integer quantity
  }
  order_status_history {
    bigint id PK
    uuid order_id FK
    order_status from_status
    order_status to_status
    uuid actor_id
    text actor_capacity
    text reason
    timestamptz created_at
  }
  order_delivery_details {
    uuid order_id PK, FK
    text recipient_name
    text recipient_phone
    text address_line
    text address_reference
    geography location
  }
  order_delivery_codes {
    uuid order_id PK, FK
    character code
    integer failed_attempts
  }
  couriers {
    uuid user_id PK, FK
    review_status status
    text document_type
    text document_number
    vehicle_type vehicle_type
    text vehicle_plate
    text photo_path
    uuid zone_id FK
    timestamptz created_at
    timestamptz updated_at
  }
  courier_documents {
    uuid id PK
    uuid courier_id FK
    text kind
    text storage_path
    review_status status
    text rejection_reason
    date expires_on
    uuid reviewed_by FK
    timestamptz created_at
  }
  couriers_availability {
    uuid courier_id PK, FK
    boolean is_online
    geography last_location
    timestamptz last_seen_at
    timestamptz updated_at
  }
  courier_locations {
    bigint id PK
    uuid courier_id FK
    uuid order_id FK
    float8 lat
    float8 lng
    real heading
    real speed_mps
    timestamptz recorded_at
  }
  delivery_assignments {
    uuid id PK
    uuid order_id FK
    uuid courier_id FK
    assignment_status status
    integer distance_to_store_m
    integer earnings_cents
    integer tip_cents
    integer bonus_cents
    timestamptz offered_at
    timestamptz expires_at
    timestamptz responded_at
    uuid settlement_id FK
  }
  delivery_events {
    bigint id PK
    uuid order_id FK
    uuid courier_id FK
    text kind
    text description
    text photo_path
    timestamptz created_at
  }
```

### Pagos y finanzas

```mermaid
erDiagram
  merchant_settlements |o--o{ commissions : "settlement_id"
  orders ||--o{ commissions : "order_id"
  orders ||--o{ coupon_redemptions : "order_id"
  courier_settlements |o--o{ delivery_assignments : "settlement_id"
  payments |o--o{ payment_events : "payment_id"
  orders ||--o{ payments : "order_id"
  payments ||--o{ refunds : "payment_id"
  payments {
    uuid id PK
    uuid order_id FK
    payment_method method
    text provider
    text environment
    text provider_reference
    payment_status status
    integer amount_cents
    text failure_reason
    uuid idempotency_key
    timestamptz created_at
    timestamptz updated_at
  }
  payment_events {
    bigint id PK
    text provider
    text event_id
    uuid payment_id FK
    jsonb payload
    timestamptz processed_at
    timestamptz received_at
  }
  refunds {
    uuid id PK
    uuid payment_id FK
    integer amount_cents
    text reason
    text status
    text provider_reference
    uuid requested_by FK
    timestamptz created_at
  }
  coupon_redemptions {
    uuid id PK
    uuid coupon_id FK
    uuid user_id FK
    uuid order_id FK
    integer discount_cents
    timestamptz created_at
  }
  commissions {
    uuid id PK
    uuid order_id FK
    uuid merchant_id FK
    integer rate_bps
    integer base_cents
    integer amount_cents
    uuid settlement_id FK
    timestamptz created_at
  }
  merchant_settlements {
    uuid id PK
    uuid merchant_id FK
    date period_start
    date period_end
    integer gross_cents
    integer commission_cents
    integer adjustments_cents
    integer net_cents
    settlement_status status
    timestamptz paid_at
    timestamptz created_at
  }
  courier_settlements {
    uuid id PK
    uuid courier_id FK
    date period_start
    date period_end
    integer earnings_cents
    integer tips_cents
    integer bonus_cents
    integer cash_collected_cents
    integer net_cents
    settlement_status status
    timestamptz paid_at
    timestamptz created_at
  }
  payout_accounts {
    uuid id PK
    uuid courier_id FK
    uuid merchant_id FK
    text kind
    text bank_name
    text account_number
    text holder_name
    timestamptz created_at
  }
```

### Interacción

```mermaid
erDiagram
  orders ||--o{ chat_messages : "order_id"
  users ||--o{ chat_messages : "sender_id"
  users ||--o{ favorites : "user_id"
  orders |o--o{ loyalty_entries : "order_id"
  users ||--o{ loyalty_entries : "user_id"
  orders |o--o{ notifications : "order_id"
  users ||--o{ notifications : "user_id"
  users ||--o{ push_tokens : "user_id"
  orders ||--o{ reviews : "order_id"
  users ||--o{ reviews : "author_id"
  orders |o--o{ support_tickets : "order_id"
  users ||--o{ support_tickets : "user_id"
  users |o--o{ support_tickets : "assigned_to"
  reviews {
    uuid id PK
    uuid order_id FK
    uuid author_id FK
    text target
    smallint rating
    text comment
    timestamptz created_at
  }
  favorites {
    uuid user_id PK, FK
    uuid merchant_id PK, FK
    timestamptz created_at
  }
  notifications {
    uuid id PK
    uuid user_id FK
    uuid order_id FK
    text title
    text body
    timestamptz read_at
    timestamptz created_at
  }
  push_tokens {
    text token PK
    uuid user_id FK
    text platform
    timestamptz created_at
  }
  chat_messages {
    bigint id PK
    uuid order_id FK
    uuid sender_id FK
    text body
    timestamptz created_at
  }
  support_tickets {
    uuid id PK
    uuid user_id FK
    uuid order_id FK
    text kind
    text subject
    text description
    ticket_status status
    uuid assigned_to FK
    text resolution
    timestamptz created_at
    timestamptz updated_at
  }
  loyalty_entries {
    bigint id PK
    uuid user_id FK
    uuid order_id FK
    integer points
    text reason
    timestamptz created_at
  }
```


## Restricciones clave

| Garantía | Mecanismo |
|---|---|
| No duplicar pedidos | `unique (customer_id, idempotency_key)` |
| Un repartidor efectivo por pedido | índice único parcial `one_courier_per_order` |
| Una oferta viva por pedido | índice único parcial `one_open_offer_per_order` |
| Un cobro vigente por pedido | índice único parcial `one_live_payment_per_order` |
| Webhooks repetidos | `unique (provider, event_id)` en `payment_events` |
| Total correcto | `orders_total_matches` |
| Estados válidos | trigger `guard_order_update` y tabla `order_status_transitions` |
| Sucursal e inventario del mismo negocio | claves foráneas compuestas con `merchant_id` |

Un usuario con pedidos no puede borrarse físicamente. `delete_account()` anonimiza
sus datos y conserva los registros contables. Sus archivos quedan anotados en `file_deletions`; falta
la tarea del servidor que los borra de Storage.

## Copias de seguridad

Plan para producción, todavía sin configurar:

1. Copias diarias de Supabase y recuperación a un punto en el tiempo (requieren plan de pago).
2. Exportación semanal cifrada con `supabase db dump`, guardada fuera de Supabase.
3. Los archivos de Storage no se incluyen en las copias de la base: se copian por separado.
4. Prueba de restauración mensual en un proyecto aparte.
