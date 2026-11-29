-- One-time local setup: creates the role and the two databases the API uses.
-- Run as a PostgreSQL superuser from the repo root:
--   psql -U postgres -f scripts/create-databases.sql
-- Safe to run again: anything that already exists is skipped.
-- Values match apps/api/.env.example. Local development only.

SELECT 'CREATE ROLE acme LOGIN PASSWORD ''acme'''
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'acme')\gexec

-- Development data.
SELECT 'CREATE DATABASE acme OWNER acme'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'acme')\gexec

-- Integration tests use their own database so they never touch development data.
SELECT 'CREATE DATABASE acme_test OWNER acme'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'acme_test')\gexec
