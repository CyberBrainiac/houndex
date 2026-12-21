-- Makes the role and the databases of the developer PC (openspec change 261217-1318, DB10).
-- Run it one time as the superuser of the local PostgreSQL 18, from the repository root:
--   psql -U postgres -v pw=<password of the role houndex> -f scripts/dev-db/create-databases.sql
-- The password comes from the command line, never from this file (SEC-07.1).
-- A second run changes nothing: each step checks that its object does not exist.

\set ON_ERROR_STOP on

-- CREATEDB: `prisma migrate dev` makes a temporary shadow database.
SELECT format('CREATE ROLE houndex LOGIN CREATEDB PASSWORD %L', :'pw')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'houndex') \gexec

-- The built-in locale C.UTF-8 gives the same text order on Windows and Linux (DB10).
SELECT format(
  'CREATE DATABASE %I OWNER houndex TEMPLATE template0 ENCODING %L LOCALE_PROVIDER builtin BUILTIN_LOCALE %L',
  name, 'UTF8', 'C.UTF-8')
FROM (VALUES ('houndex'), ('houndex_test')) AS db(name)
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = db.name) \gexec

-- Check: each line must show b, C.UTF-8 and UTF8.
SELECT datname, datlocprovider, datlocale, pg_encoding_to_char(encoding) AS encoding
FROM pg_database WHERE datname IN ('houndex', 'houndex_test') ORDER BY datname;
