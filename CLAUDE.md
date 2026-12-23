# RABIT: guía para Claude

Plataforma de delivery para el Perú. Interfaz, documentación y mensajes de error en español; código
e identificadores en inglés.

## Reglas
- Trabajar por fases (`docs/architecture.md` §6). No empezar una sin cumplir el criterio de la anterior.
- No inventar resultados de pruebas ni decir que una integración funciona sin verificarla.
- Actualizar `PROGRESS.md` al terminar cada tarea.
- Precios, comisiones, envío y estados se calculan en la base; nunca confiar en valores de la app.
- Tarifas y comisiones salen de tablas, no del código.
- Nunca marcar como aprobado un pago simulado fuera del entorno `sandbox`.

## Base de datos
- No editar migraciones ya publicadas: crear una nueva.
- Tabla nueva: RLS, permisos explícitos, índices en claves foráneas y prueba de acceso ajeno.
- Función nueva: `set search_path = ''`, revocar a `public`/`anon` y otorgar lo mínimo.
- Errores para la API: `PT403`, `PT404`, `PT409`, `PT422`.
- El estado de un pedido solo cambia por `transition_order` o `confirm_delivery`.
- Tras migrar: `npm run db:reset && npm run db:types`.

## Código
- Dinero en céntimos enteros; mostrar con `formatPEN`.
- Colores desde `@rabit/ui`; texto oscuro sobre naranja y `primaryText` para texto naranja.
- React fijado a 19.3.0 por Expo SDK 58; no actualizarlo por separado.

## Verificar
`npm run typecheck && npm test && npm run test:integration && npm run build:web`

Recorridos: `npm run build:mobile-web && npm run test:e2e`. Si cambian las apps, recompilar antes.
`CHROMIUM_PATH` permite usar un Chromium ya instalado.
