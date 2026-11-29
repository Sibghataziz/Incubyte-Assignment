# Incubyte-Assignment

## Local setup

Requirements: Node.js 24 (see `.nvmrc`) and PostgreSQL 16.

1. Create the database role and databases (once, as a PostgreSQL superuser):

   ```
   psql -U postgres -f scripts/create-databases.sql
   ```

   This creates the role `acme` (password `acme`), the development database `acme`
   and the test database `acme_test`. Running it again skips anything that already exists.
   If PostgreSQL listens on a port other than 5432, add `-p <port>` here and use the same
   port in `DATABASE_URL` in step 2.

2. Install dependencies and configure the API:

   ```
   npm install
   cp apps/api/.env.example apps/api/.env
   ```

3. Check everything works:

   ```
   npm run lint
   npm run typecheck
   npm test
   ```
