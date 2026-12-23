# API

Las apps usan `@rabit/api-client`, sobre la API de Supabase. Se necesita la clave pública y, salvo
para el catálogo, una sesión iniciada. RLS filtra cada respuesta.

## Disponible en la fase 0

| Función (`POST /rest/v1/rpc/...`) | Quién | Efecto |
|---|---|---|
| `transition_order(p_order_id, p_to, p_reason?)` | Participantes del pedido | Cambia el estado si la regla lo permite. Repetirla es seguro. |
| `confirm_delivery(p_order_id, p_code)` | Repartidor del pedido | Devuelve `delivered`, `invalid_code` o `locked` (5 intentos). |
| `set_user_status(p_user, p_status)` | Admin | Activa o suspende una cuenta. |
| `set_user_role(p_user, p_role, p_granted)` | Admin | Otorga o retira un rol. |
| `review_account(p_kind, p_id, p_status)` | Admin | Aprueba o rechaza un `merchant` o `courier`. |

Lectura y escritura directa (`/rest/v1/<tabla>`) según RLS: catálogo público; cada negocio edita su
catálogo; cada persona edita su perfil, direcciones y favoritos. Pedidos, pagos, comisiones y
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
| 1 | Registrar negocio, registrar repartidor, eliminar cuenta |
| 2 | Establecimientos cercanos, cotizar, aplicar cupón, crear pedido |
| 3 | Ofertar, aceptar y rechazar reparto; ruta; notificaciones |
| 4 | Iniciar pago, webhook firmado, reembolsar, conciliar |
| 5 | Liquidar, reportes e indicadores |
