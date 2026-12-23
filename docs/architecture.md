# Arquitectura de RABIT

## 1. Sistema

```mermaid
flowchart TB
  C["RABIT Cliente<br/>Expo · Android e iOS"]
  R["RABIT Repartidor<br/>Expo · Android e iOS"]
  N["RABIT Negocios<br/>Next.js en Vercel"]
  A["RABIT Admin<br/>Next.js en Vercel"]
  subgraph S["Supabase"]
    AU["Auth"]
    API["API REST con RLS"]
    RT["Realtime"]
    ST["Storage"]
    EF["Edge Functions"]
    DB[("PostgreSQL + PostGIS<br/>reglas de negocio, RLS, auditoría")]
  end
  P["Pasarela de pago"]
  M["Mapas y rutas"]
  X["Notificaciones push"]
  C & R & N & A --> AU & API & RT & ST
  API --> DB
  RT --- DB
  EF --> DB
  C & N & A --> EF
  EF --> P & M & X
  P -- "webhook firmado" --> EF
```

**Principio central:** las apps solicitan, el servidor decide. Precios, comisiones, envío, estados y
asignaciones se calculan o validan en PostgreSQL. Una app modificada no puede alterar un pedido.

| Capa | Responsabilidad |
|---|---|
| Apps | Interfaz, permisos del dispositivo, sesión. Solo llevan la clave pública. |
| Funciones SQL (RPC) | Operaciones atómicas: cotizar, crear pedido, cambiar estado, asignar, liquidar. |
| Row Level Security | Qué filas puede leer o editar cada persona, aunque llame a la API sin usar la app. |
| Edge Functions | Todo lo que necesita un secreto o un tercero: pagos, webhooks, rutas, push. |

## 2. Decisiones técnicas

| Decisión | Motivo |
|---|---|
| Expo SDK 58, React Native 0.88, Next.js 16, TypeScript 6 | Versiones estables a diciembre de 2026. Se usa TypeScript 6 porque es la que trae la plantilla oficial de Expo 58. |
| npm workspaces | Un solo repositorio sin instalar herramientas adicionales. |
| Dinero en céntimos enteros | Evita errores de redondeo. S/ 18.90 se guarda como 1890. |
| Porcentajes en puntos básicos | 15 % se guarda como 1500; permite tasas como 12.5 %. |
| Lógica crítica en PostgreSQL | Transacciones y bloqueos evitan pedidos, cobros y asignaciones duplicados. |
| Pago y pedido con estados separados | Un reembolso no altera la historia logística del pedido. |
| Datos personales en tablas aparte | El negocio no recibe la dirección del cliente; el repartidor deja de verla al entregar. |
| Texto oscuro sobre el naranja #FF7418 | El texto blanco no alcanza el contraste mínimo de accesibilidad (4.5:1). |
| Paneles web con sesión en el navegador | Todo permiso se aplica en la base; no hace falta un servidor intermedio. |
| Código por correo en lugar de enlace | Funciona igual en las apps y en la web, sin configurar enlaces profundos. |

**Por decidir:** el proveedor de mapas (Google Maps o Mapbox, fase 3) y la pasarela de pago (fase 4).
Ambos quedarán detrás de un adaptador para poder cambiarlos.

## 3. Estructura de carpetas

```text
RABIT/
├── apps/
│   ├── customer-mobile/   RABIT Cliente (Expo)
│   ├── courier-mobile/    RABIT Repartidor (Expo)
│   ├── merchant-web/      RABIT Negocios (Next.js)
│   └── admin-web/         RABIT Admin (Next.js)
├── packages/
│   ├── types/             Estados, roles, dinero y tipos generados de la base
│   ├── validation/        Formularios: celular, DNI, RUC, dirección
│   ├── api-client/        Acceso tipado al backend
│   └── ui/                Colores y componentes móviles y web
├── supabase/
│   ├── migrations/        Esquema, reglas y permisos
│   ├── functions/         Edge Functions (desde la fase 3)
│   └── seed.sql           Datos ficticios para desarrollo
├── assets/                Logotipo, íconos e imágenes
├── tests/                 unit · integration · e2e
└── docs/                  Arquitectura, base de datos y API
```

## 4. Estados del pedido

```mermaid
stateDiagram-v2
  [*] --> pending_confirmation
  pending_confirmation --> confirmed: negocio (pago autorizado o efectivo)
  confirmed --> preparing: negocio
  preparing --> ready_for_pickup: negocio
  ready_for_pickup --> courier_assigned: sistema, soporte o admin
  courier_assigned --> courier_at_store: repartidor
  courier_at_store --> picked_up: repartidor
  picked_up --> on_the_way: repartidor
  on_the_way --> delivered: repartidor con código, o admin con motivo
  courier_assigned --> ready_for_pickup: reasignación con motivo
  courier_at_store --> ready_for_pickup: reasignación con motivo
  delivered --> [*]
```

- El cliente cancela solo antes de la confirmación. El negocio cancela hasta la preparación, con
  motivo. Soporte y administración cancelan en cualquier estado no final, con motivo.
- Cada cambio guarda fecha, responsable, rol y motivo en `order_status_history`.
- La búsqueda de repartidor podrá empezar durante la preparación, pero el pedido pasa a
  `courier_assigned` solo cuando está listo, para respetar el orden pedido.
- Pago: `pending → authorized → paid → refunded`, o `failed` desde los dos primeros.

## 5. Navegación por tipo de usuario

### Cliente
```mermaid
flowchart LR
  L["Registro o ingreso"] --> D["Dirección"] --> I["Inicio"]
  I --> B["Buscar"] --> E
  I --> E["Establecimiento"] --> PR["Producto"] --> CA["Carrito"] --> PA["Pago"] --> SE["Seguimiento"]
  SE --> CH["Chat"]
  SE --> CAL["Calificar"]
  I --> PE["Pedidos"] --> SE
  PE --> RE["Repetir o reclamar"]
  I --> PF["Perfil: direcciones, favoritos, puntos, soporte"]
```
### Repartidor
```mermaid
flowchart LR
  L["Registro"] --> DO["Documentos"] --> V["Validación"] --> R["Disponible"]
  R --> O["Oferta"] -- acepta --> T["Ir al local"] --> RC["Recoger"] --> CL["Ir al cliente"] --> CO["Código"] --> R
  O -- "rechaza o vence" --> R
  R --> G["Ganancias"] --> LI["Liquidaciones"]
```
### Negocio
```mermaid
flowchart LR
  L["Registro"] --> V["Validación"] --> P["Pedidos en vivo"]
  P --> AC["Aceptar o rechazar"] --> PR["Preparar"] --> LI["Listo"]
  P --> CA["Catálogo e inventario"]
  P --> SU["Sucursales y horarios"]
  P --> PM["Promociones"]
  P --> RE["Reportes y liquidaciones"]
```
### Administración y soporte
```mermaid
flowchart LR
  L["Ingreso"] --> T["Indicadores"]
  T --> U["Usuarios y roles"]
  T --> V["Validar negocios y repartidores"]
  T --> P["Pedidos, mapa e incidencias"] --> R["Reembolsos y reclamos"]
  T --> F["Tarifas, comisiones y liquidaciones"]
  T --> C["Categorías, cupones y promociones"]
```

## 6. Cronograma por fases

El orden es fijo y cada fase empieza solo cuando se cumple el criterio de la anterior. No se fijan
fechas porque varias fases dependen de cuentas y aprobaciones de terceros.

| Fase | Contenido | Criterio de salida | Se necesita de RABIT |
|---|---|---|---|
| 0. Base | Arquitectura, esquema, permisos, estados, estructura | Pruebas aprobadas y las cuatro apps compilan | Repositorio |
| 1. Cuentas | Registro, ingreso, recuperación, direcciones, alta de negocios y repartidores, validación en Admin | Cada rol entra y solo ve lo suyo | Proyecto Supabase, correo o SMS, Google (opcional) |
| 2. Pedidos | Catálogo, búsqueda cercana, carrito, cotización, cupones, efectivo, recepción en Negocios | Un pedido en efectivo llega de Cliente a «listo» | Negocios piloto |
| 3. Reparto | Asignación automática, ofertas, mapas, GPS, chat, push, código | Pedido entregado con dos celulares reales | Cuenta de mapas, cuenta Expo |
| 4. Pagos | Pasarela en sandbox, webhooks, reembolsos, conciliación, Yape y Plin si el proveedor los habilita | Pagos aprobados, fallidos y repetidos correctos en sandbox | RUC y afiliación a la pasarela |
| 5. Gestión | Comisiones, liquidaciones, reportes, indicadores, reseñas, puntos, soporte, publicidad y suscripciones | Un pedido queda liquidado y cuadra al céntimo | Tarifas y comisiones reales |
| 6. Lanzamiento | Seguridad, rendimiento, E2E, manuales, APK, iOS, despliegue web | Informe de pruebas sin fallos críticos | Cuentas de Apple, Google Play y Vercel; términos y privacidad |

## 7. Seguridad

- Todo denegado por defecto; RLS activa en todas las tablas y comprobada con pruebas.
- El registro siempre asigna el rol `customer`. Los demás roles los otorga un administrador.
- Suspender una cuenta quita sus permisos de inmediato, sin esperar a que venza la sesión.
- Documentos en un bucket privado. RABIT nunca guarda números de tarjeta.
- GPS visible solo para el cliente del pedido durante el reparto.
- Pendiente antes de publicar: límite de solicitudes en Edge Functions, borrado automático del
  historial GPS, segundo factor para administradores, y revisión legal de la Ley 29733 de
  protección de datos personales y del Libro de Reclamaciones.
