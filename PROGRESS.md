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
- [x] Revisión de documentos, aprobación, roles y suspensión en Admin

Verificado contra Supabase local:

| Comprobación | Resultado |
|---|---|
| Tipos de TypeScript | Sin errores |
| Pruebas unitarias | 23 de 23 |
| Pruebas de integración y permisos | 44 de 44 |
| Recorridos en navegador de las cuatro apps | 5 de 5 |
| Paquete de Cliente (Android) y Repartidor (iOS) | Correcto |

Los recorridos usan la versión web de las apps móviles. Cámara, GPS, almacén seguro y selector de
fotos reales siguen sin probarse en un celular.

Pendiente de esta fase:
- [ ] Verificar el celular por SMS e ingresar con él: requiere un proveedor de SMS
- [ ] Ingreso con Google: requiere credenciales de Google
- [ ] Envío real de correos: requiere un servidor SMTP
- [ ] Marcar la dirección en un mapa (fase 3); por ahora solo se usa el GPS
- [ ] Borrar de Storage los archivos de cuentas eliminadas (quedan anotados en `file_deletions`)
- [ ] Foto de perfil y medio de liquidación del repartidor
- [ ] Horarios, logo, portada y más sucursales del negocio (se harán con el catálogo, fase 2)

## Siguiente: Fase 2 · Pedidos
- [ ] Catálogo, inventario, horarios y sucursales en Negocios
- [ ] Búsqueda y establecimientos cercanos
- [ ] Carrito, cotización y cupones calculados en el servidor
- [ ] Crear pedido en efectivo y recibirlo en Negocios en tiempo real
