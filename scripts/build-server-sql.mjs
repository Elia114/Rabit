// Une las migraciones en un solo archivo para crear el servidor desde el editor SQL de Supabase.
// Uso: node scripts/build-server-sql.mjs > servidor-rabit.sql
import { readFileSync, readdirSync } from 'node:fs';

const dir = 'supabase/migrations';
const files = readdirSync(dir).filter((name) => name.endsWith('.sql')).sort();
const seed = readFileSync('supabase/seed.sql', 'utf8');
// Solo las categorías: las cuentas de demostración tienen una contraseña pública.
const categories = /insert into public\.categories[\s\S]*?;\n/.exec(seed)?.[0];
if (!categories) throw new Error('No se encontraron las categorías en seed.sql');

// Registra las migraciones para que "supabase db push" no las repita más adelante.
const applied = files.map((name) => {
  const [, version, title] = /^(\d+)_(.+)\.sql$/.exec(name);
  return `  ('${version}', '${title}')`;
});

process.stdout.write(`-- Servidor de RABIT. Ejecutar UNA vez en un proyecto nuevo de Supabase.
begin;

${files.map((name) => `-- ===== ${name} =====\n${readFileSync(`${dir}/${name}`, 'utf8')}`).join('\n')}
-- ===== Categorías iniciales =====
${categories}
-- ===== Registro de migraciones =====
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations
  (version text primary key, statements text[], name text);
insert into supabase_migrations.schema_migrations (version, name) values
${applied.join(',\n')};

commit;
`);
