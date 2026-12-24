#!/usr/bin/env bash
# Teste les migrations et les webhooks sur une vraie base Postgres, sans projet Supabase.
# Il faut Postgres, PostgREST et Deno. BASE est l'adresse d'un serveur Postgres de test.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${BASE:?Exemple : BASE=postgres://postgres:motdepasse@localhost:5432}"
export PGOPTIONS='--client-min-messages=warning'

psql -q "$BASE/postgres" -c 'drop database if exists mortaiz_test' -c 'create database mortaiz_test'
trap 'kill $(jobs -p) 2>/dev/null || true' EXIT
export BASE_TEST="$BASE/mortaiz_test"

# Les rôles que Supabase crée tout seul.
psql -q "$BASE_TEST" <<'SQL'
do $$ begin
  if not exists (select from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
SQL
for migration in migrations/*.sql; do psql -q -v ON_ERROR_STOP=1 -1 "$BASE_TEST" -f "$migration"; done

PGRST_DB_URI="$BASE_TEST" PGRST_DB_ANON_ROLE=service_role PGRST_DB_SCHEMAS=public PGRST_SERVER_PORT=4031 PGRST_LOG_LEVEL=crit postgrest >/dev/null &
deno test --quiet --allow-net --allow-env --allow-read --allow-run tests/webhooks.test.ts
