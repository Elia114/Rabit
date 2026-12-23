# API

Las apps usan `@rabit/api-client`, sobre la API de Supabase. Se necesita la clave pública y, salvo
para el catálogo, una sesión iniciada. RLS filtra cada respuesta.

## Pedidos y administración (fase 0)

| Función (`POST /rest/v1/rpc/...`) | Quién | Efecto |
|---|---|---|
| `transition_order(p_order_id, p_to, p_reason?)` | Participantes del pedido | Cambia el estado si la regla lo permite. Repetirla es seguro. |
| `confirm_delivery(p_order_id, p_code)` | Repartidor del pedido | Devuelve `delivered`, `invalid_code` o `locked` (5 intentos). |
| `set_user_status(p_user, p_status)` | Admin | Activa o suspende una cuenta. |
| `set_user_role(p_user, p_role, p_granted)` | Admin | Otorga o retira un rol. |
| `review_account(p_kind, p_id, p_status, p_note?)` | Admin | Aprueba, rechaza o suspende un `merchant` o `courier`. Aprobar exige sus documentos obligatorios; rechazar o suspender, un motivo. |

## Cuentas (fase 1)

El registro, el ingreso y la recuperación usan Supabase Auth con códigos de 6 dígitos por correo.

| Función | Quién | Efecto |
|---|---|---|
| `save_address(...)` | Cuenta activa | Crea o edita una dirección en el Perú y mantiene una sola principal. |
| `delete_address(p_id)` | Dueño | Elimina la dirección. |
| `register_merchant(...)` | Cuenta activa | Crea un negocio pendiente con su sucursal y la comisión inicial configurada. |
| `register_courier(...)` | Cuenta activa | Crea o corrige una solicitud de repartidor aún no aprobada. |
| `submit_courier_document(p_kind, p_path)` | Repartidor | Envía a revisión un archivo ya subido a `documents`. |
| `submit_merchant_document(p_merchant_id, p_kind, p_path)` | Dueño del negocio | Igual, para un negocio. |
| `save_courier_payout(p_kind, p_account_number, p_holder_name, p_bank_name?)` | Repartidor | Guarda su única cuenta de cobro: CCI, Yape o Plin. |
| `save_branch_hours(p_branch_id, p_hours)` | Dueño, gerente o admin | Reemplaza el horario semanal completo de una sucursal. |
| `review_document(p_kind, p_id, p_approved, p_reason?)` | Admin | Aprueba o rechaza un documento. |
| `delete_account()` | Cuenta activa | Anonimiza los datos y bloquea el ingreso. Se niega con pedidos en curso, negocio propio o rol del equipo. |

Edge Function `POST /functions/v1/purge-files`: borra los archivos de cuentas eliminadas. Requiere la
cabecera `x-cron-secret`.

Lectura y escritura directa (`/rest/v1/<tabla>`) según RLS: catálogo público; cada negocio edita su
catálogo; cada persona edita su perfil y favoritos. Pedidos, pagos, comisiones y
liquidaciones no aceptan escrituras directas.

### Errores

| HTTP | Significado |
|---|---|
| 401 / 403 | Sin sesión o sin permiso |
| 404 | No existe o no te pertenece (no se distingue a propósito) |
| 409 | Transición u operación no permitida en el estado actual |
| 422 | Falta un dato, por ejemplo el motivo |

## Previsto

| Fase | Operaciones |
|---|---|
| 2 | Establecimientos cercanos, cotizar, aplicar cupón, crear pedido |
| 3 | Ofertar, aceptar y rechazar reparto; ruta; notificaciones |
| 4 | Iniciar pago, webhook firmado, reembolsar, conciliar |
| 5 | Liquidar, reportes e indicadores |
