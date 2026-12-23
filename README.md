<p align="center"><img src="assets/logo/rabit-logo.svg" alt="RABIT" width="220"></p>

# RABIT

**Pídelo. RABIT te lo lleva.** Plataforma de delivery para el Perú: apps de Cliente y Repartidor, y
paneles de Negocios y Administración sobre un mismo backend.

Estado: **fase 0 (base)**. Todavía no se pueden hacer pedidos desde las apps. Ver
[PROGRESS.md](PROGRESS.md).

## Instalación

Requisitos: Node.js 22.12 o superior y Docker Desktop en ejecución.

```bash
npm install
npm run db:start     # Supabase local; muestra la URL y la clave pública
npm run db:reset     # Migraciones y datos de demostración
```

Copia las variables de [.env.example](.env.example) en `apps/customer-mobile/.env.local` y completa
la clave pública (`sb_publishable_...`).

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
```

## Cuentas de demostración (solo local)

Contraseña: `RabitDemo2026!`. Correos `@rabit.test`: `admin`, `cliente`, `cliente2`, `negocio`,
`negocio2`, `repartidor`, `repartidor2`, `soporte`.

## Documentación

[Arquitectura](docs/architecture.md) · [Base de datos](docs/database.md) · [API](docs/api.md)
