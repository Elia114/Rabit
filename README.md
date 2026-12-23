<p align="center"><img src="assets/logo/rabit-logo.svg" alt="RABIT" width="220"></p>

# RABIT

**Pídelo. RABIT te lo lleva.** Plataforma de delivery para el Perú: apps de Cliente y Repartidor, y
paneles de Negocios y Administración sobre un mismo backend.

Estado: **fase 1 (cuentas)**. Todavía no se pueden hacer pedidos desde las apps. Ver
[PROGRESS.md](PROGRESS.md).

## Instalación

Requisitos: Node.js 22.12 o superior y Docker Desktop en ejecución.

```bash
npm install
cp supabase/functions/.env.example supabase/functions/.env
npm run db:start     # Supabase local; muestra la URL y la clave pública
npm run db:reset     # Migraciones y datos de demostración
```

Crea un `.env.local` en cada carpeta de `apps/` con las variables que indica
[.env.example](.env.example) y completa la clave pública (`sb_publishable_...`).

Los correos de prueba, con sus códigos, llegan a http://127.0.0.1:54324.

| Comando | Abre |
|---|---|
| `npm run customer` | RABIT Cliente (tecla `w` para verlo en el navegador) |
| `npm run courier` | RABIT Repartidor |
| `npm run merchant` | RABIT Negocios en http://localhost:3000 |
| `npm run admin` | RABIT Admin en http://localhost:3001 |

## Pruebas

```bash
npm run typecheck
npm test                    # Unitarias
npm run test:integration    # Requiere Supabase local con db:reset

npx playwright install chromium
npm run build:web && npm run build:mobile-web
npm run test:e2e            # Recorridos en el navegador
```

## Cuentas de demostración (solo local)

Contraseña: `RabitDemo2026!`. Correos `@rabit.test`: `admin`, `cliente`, `cliente2`, `negocio`,
`negocio2`, `repartidor`, `repartidor2`, `soporte`.

## Primer administrador en producción

Crea la cuenta desde RABIT Cliente y ejecuta una vez en el editor SQL de Supabase:

```sql
insert into public.user_roles (user_id, role_code)
select id, 'admin' from public.users where email = 'CORREO_DEL_ADMINISTRADOR';
```

Los siguientes roles se otorgan desde RABIT Admin.

## Borrado de archivos en producción

`purge-files` borra los archivos de las cuentas eliminadas. Al publicarla:

1. `npx supabase secrets set CRON_SECRET=...` con un valor aleatorio de al menos 16 caracteres.
2. `npx supabase functions deploy purge-files`
3. Programa una llamada diaria: `POST /functions/v1/purge-files` con la cabecera `x-cron-secret`.
   Si responde `"more": true`, quedan archivos y conviene repetirla.

## Documentación

[Arquitectura](docs/architecture.md) · [Base de datos](docs/database.md) · [API](docs/api.md)
