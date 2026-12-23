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
- Las apps son estructuras navegables. Solo Inicio de Cliente lee datos reales.
- El flujo de pedido se prueba por la API; los pedidos y la asignación se crean con SQL de prueba.
- Las tarifas y comisiones cargadas son ejemplos editables, no valores comerciales acordados.

## Siguiente: Fase 1 · Cuentas
- [ ] Registro, ingreso, verificación y recuperación de contraseña
- [ ] Perfil, direcciones y eliminación de cuenta
- [ ] Alta de negocios y repartidores con documentos
- [ ] Validación, roles y suspensión en Admin
