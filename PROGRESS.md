# Progreso de RABIT

## Fase 0 · Base (23-12-2026)

Completado:
- [x] Arquitectura, navegación, diagrama de datos y cronograma
- [x] Monorepo con cuatro apps y cuatro paquetes compartidos
- [x] Esquema con RLS, auditoría, almacenamiento y datos de demostración
- [x] Máquinas de estado de pedidos y pagos; código de entrega con límite de intentos
- [x] Logotipo en SVG y PNG, e íconos de las apps

Verificado contra Supabase local (Auth, API, Storage y PostgreSQL 17 reales):

| Comprobación | Resultado |
|---|---|
| Tipos de TypeScript | Sin errores |
| Pruebas unitarias | 20 de 20 |
| Pruebas de integración y permisos | 35 de 35 |
| Compilación de Negocios y Admin | Correcta |
| Paquete JavaScript de Cliente y Repartidor (Android, iOS y web) | Correcto |
| Pantalla de Cliente en navegador con datos de la base | Correcta |
| Integración continua en GitHub (tipos, pruebas y paneles web) | Correcta |

Sin verificar:
- [ ] Apps en un celular o emulador, y compilación de APK con EAS (requiere cuenta Expo)
- [ ] Actualizaciones de Realtime en vivo; solo está configurada la publicación
- [ ] Supabase en la nube, Vercel, pagos, mapas, SMS y notificaciones

Limitaciones actuales:
- El flujo de pedido se prueba por la API; los pedidos y la asignación se crean con SQL de prueba.
- Las tarifas y comisiones cargadas son ejemplos editables, no valores comerciales acordados.

## Fase 1 · Cuentas (23-12-2026)

Completado:
- [x] Registro, ingreso, verificación y recuperación de contraseña por código de correo
- [x] Perfil, direcciones y eliminación de cuenta en Cliente
- [x] Alta de repartidores y negocios con documentos privados
- [x] Foto y cuenta de cobro del repartidor; logo, portada y horarios del negocio
- [x] Borrado de los archivos de cuentas eliminadas (`purge-files`)
- [x] Revisión de documentos, aprobación, roles y suspensión en Admin

Verificado contra Supabase local:

| Comprobación | Resultado |
|---|---|
| Tipos de TypeScript | Sin errores |
| Pruebas unitarias | 24 de 24 |
| Pruebas de integración y permisos | 49 de 49 |
| Recorridos en navegador de las cuatro apps | 5 de 5 |
| Paquete de Cliente (Android) y Repartidor (iOS) | Correcto |

Los recorridos usan la versión web de las apps móviles. Cámara, GPS, almacén seguro y selector de
fotos reales siguen sin probarse en un celular.

Pendiente de esta fase:
- [ ] Verificar el celular por SMS e ingresar con él: requiere un proveedor de SMS
- [ ] Ingreso con Google: requiere credenciales de Google
- [ ] Envío real de correos: requiere un servidor SMTP
- [ ] Marcar la dirección en un mapa (fase 3); por ahora solo se usa el GPS
- [ ] Publicar `purge-files` y programar su llamada diaria: requiere el proyecto Supabase en la nube
- [ ] Agregar más sucursales a un negocio (fase 2, con el catálogo)

## Siguiente: Fase 2 · Pedidos
- [ ] Catálogo, inventario y sucursales en Negocios
- [ ] Búsqueda y establecimientos cercanos
- [ ] Carrito, cotización y cupones calculados en el servidor
- [ ] Crear pedido en efectivo y recibirlo en Negocios en tiempo real

## APK de demostración (23-12-2026)

RABIT Cliente y RABIT Repartidor 0.1.0 para Android, con datos de ejemplo y sin servidor. Se compilan con
`.github/workflows/android.yml` y están en la versión preliminar `demo-0.1.0`.

Verificado en un emulador de Android 14: ambos se instalan, abren, inician sesión y muestran el perfil.

Limitaciones:
- No se han probado en un celular físico.
- Nada se guarda y no se pueden hacer pedidos (fase 2).
- Usan la firma de depuración: sirven para instalar a mano, no para Google Play.
