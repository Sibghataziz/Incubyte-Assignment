# Backend Architecture

How the API in [`docs/api/openapi.yaml`](../api/openapi.yaml) is built on the data model in [`docs/data-model/`](../data-model/). Design only; no application code.

**Stack:** Node.js + Express 5 (TypeScript), PostgreSQL, Drizzle ORM ([ADR 0003](../adr/0003-orm.md)), Joi for request validation on the API (Zod stays in the browser), Vitest, REST under `/api/v1`, plus `GET /health` outside the versioned API.
**Decisions:** [ADR 0002 – Layered architecture](../adr/0002-layered-architecture.md).
**Related:** [request traces](request-flow.md) · [testing strategy](testing.md).

## 1. Layers

Every request flows in **one direction only**:

```
route ──▶ versioned controller ──▶ business service ──▶ db service (repository) ──▶ ORM model ──▶ PostgreSQL
```

```mermaid
flowchart LR
    R[routes/] --> C[controllers/vN/]
    C --> S[services/]
    S --> D[(db/repositories/)]
    D --> M[db/models/]
    M --> PG[(PostgreSQL)]
    C -. uses .-> V[controllers/vN/validators/]
    S -. uses .-> DM[domain/]
    D -. uses .-> DM
```

**Only controllers (and their Joi schemas) are versioned.** Routes, services, repositories and models are single, shared folders.

## 2. Folder structure

The repo is an npm workspace (`apps/api`, `apps/web`); this document covers `apps/api`.

```
apps/api/
├── package.json                      Scripts: dev, build, start, test, db:migrate, db:seed
├── tsconfig.json                     Strict TypeScript settings
├── .env.example                      Every environment variable, with safe example values
├── vitest.config.ts                  Vitest config (unit and integration projects)
├── drizzle.config.ts                 drizzle-kit config: schema location, migrations folder, database URL
├── .dependency-cruiser.cjs           Import rules from §4, checked in CI
│
├── src/
│   ├── server.ts                     Starts the HTTP server; graceful shutdown closes the DB pool
│   ├── app.ts                        Builds the Express app: security headers (helmet), CORS for CORS_ORIGIN, JSON body limit, request ID and logging → /health → /api routes → not-found → error handler; no listen, so tests can import it
│   ├── container.ts                  Composition root: creates repositories, injects them into services, services into controllers
│   │
│   ├── config/
│   │   └── index.ts                  Reads environment variables, validates them with Joi at startup, exports typed config
│   │
│   ├── lib/
│   │   └── logger.ts                 Pino logger; request-scoped child loggers carry the request ID
│   │
│   ├── middleware/
│   │   ├── request-id.ts             Reads or creates X-Request-Id and puts it on the request and response
│   │   ├── request-logger.ts         Logs method, path, status and duration (never bodies: salaries and emails are personal data)
│   │   ├── auth.ts                   The single auth slot; a pass-through in v1
│   │   ├── validate.ts               validateBody, validateQuery, validateParams: Joi middlewares writing req.valid.body / .query / .params
│   │   ├── not-found.ts              404 NOT_FOUND envelope for unknown routes
│   │   └── error-handler.ts          Maps domain errors to HTTP status + error envelope; unknown errors → 500 INTERNAL_ERROR
│   │
│   ├── routes/
│   │   ├── index.ts                  Mounts /api, applies the auth slot once, registers every resource router
│   │   ├── health.routes.ts          GET /health, mounted outside /api/v1 and outside the auth slot
│   │   ├── employees.routes.ts       /v1/employees → controllers/v1/employees (v2 mounted here later)
│   │   ├── insights.routes.ts        /v1/insights → controllers/v1/insights
│   │   ├── countries.routes.ts       /v1/countries → controllers/v1/countries
│   │   └── departments.routes.ts     /v1/departments → controllers/v1/departments
│   │
│   ├── controllers/
│   │   ├── health.controller.ts      Unversioned (the endpoint is outside the versioned API): 200 when the database answers, else 503
│   │   └── v1/
│   │       ├── employees.controller.ts    list, get, create, update, setStatus: read request, call one service method, shape v1 response
│   │       ├── insights.controller.ts     summary, countries, departments, country detail
│   │       ├── countries.controller.ts    list countries
│   │       ├── departments.controller.ts  list departments with job titles
│   │       ├── envelope.ts                v1 response helpers: { data }, { data, meta }, pagination meta
│   │       └── validators/
│   │           ├── employees.schema.ts    Joi: list query, id param, create body, update body, status body
│   │           ├── insights.schema.ts     Joi: country code param, groupBy query
│   │           ├── countries.schema.ts    Joi: no query parameters accepted; any unknown parameter → 400
│   │           └── departments.schema.ts  Joi: no query parameters accepted; any unknown parameter → 400
│   │
│   ├── services/                     Business services: all rules, version-independent, no HTTP, no SQL
│   │   ├── health.service.ts         Asks the health repository whether the database is reachable
│   │   ├── employees.service.ts      List (filter checks, salary-sort rule), get, create, update (currency and salary rules), set status (idempotent)
│   │   ├── insights.service.ts       Summary, per-country, per-department and country-detail stats; USD conversion with ratesAsOf; small-sample flag
│   │   ├── countries.service.ts      Country list for filters and forms
│   │   └── departments.service.ts    Departments with their job titles
│   │
│   ├── domain/                       Pure, framework-free building blocks used by services (and errors by middleware)
│   │   ├── errors.ts                 DomainError with codes VALIDATION_ERROR, NOT_FOUND, EMAIL_TAKEN, SORT_REQUIRES_COUNTRY
│   │   ├── types.ts                  Plain types: Employee, Money, PayStats, Page, ListEmployeesQuery, …
│   │   ├── money.ts                  Minor/major units, salary upper bound, round-once rule on exact decimal strings (half away from zero, no floating point)
│   │   ├── normalise.ts              Trim names; trim and lower-case emails
│   │   ├── dates.ts                  hiredOn rule: plain YYYY-MM-DD, not later than UTC today + 1 day (clock injected)
│   │   └── repositories.ts           Repository interfaces the services depend on (implemented in db/repositories)
│   │
│   └── db/
│       ├── client.ts                 One node-postgres pool and the Drizzle instance; connect and close
│       ├── models/                   Drizzle table definitions, matching docs/data-model/schema.sql exactly (constraints and index names included)
│       │   ├── currencies.model.ts
│       │   ├── exchange-rates.model.ts
│       │   ├── countries.model.ts
│       │   ├── departments.model.ts
│       │   ├── job-titles.model.ts
│       │   ├── employees.model.ts
│       │   └── index.ts              Exports all models
│       ├── repositories/             DB services: every query lives here
│       │   ├── health.repository.ts         SELECT 1 with a short timeout
│       │   ├── employees.repository.ts      Page + total + status counts, find by id, email lookup, insert, update (sets updated_at), set status
│       │   ├── insights.repository.ts       Aggregates in SQL: counts, min, max, avg, median, and USD-converted totals and medians (exact NUMERIC, unrounded)
│       │   ├── countries.repository.ts      List, find by code, exists
│       │   ├── departments.repository.ts    List with job titles, job title exists
│       │   └── exchange-rates.repository.ts Rates and their as-of date
│       ├── migrations/               SQL migrations from drizzle-kit, plus one custom migration creating the pg_trgm extension
│       └── seed/
│           ├── index.ts              CLI entry: npm run db:seed [--reset]
│           ├── reference-data.ts     Countries, currencies, fixed rates, departments, job titles, salary ranges (docs/data-model/seed-data.md)
│           ├── random.ts             Seeded random generator and deterministic UUIDs
│           ├── generator.ts          Pure function: seed → 10,000 employee rows, referring to job titles by name (no database access)
│           └── writer.ts             Inserts reference data, resolves job-title names to their IDs, then batched inserts of 1,000 with ON CONFLICT DO NOTHING, in one transaction
│
└── test/
    ├── unit/                         Mirrors src/: domain, services (fake repositories), validators, middleware, controllers, seed generator
    ├── integration/                  Real PostgreSQL: repositories, migrations vs schema.sql, seed, API end to end
    ├── contract/                     Real responses validated against docs/api/openapi.yaml (OpenAPI response validator)
    └── helpers/                      Test database setup and reset, fixtures, in-memory fake repositories
```

## 3. Layer responsibilities

| Layer | Does | Must not |
|-------|------|----------|
| **Routes** | Map a path and method to a controller function for each supported version; attach Joi validation middleware; sit behind the auth slot | Contain logic, read bodies, call services |
| **Controllers (versioned)** | Read the validated request; call **exactly one** service method; shape the response for that version (status code, `{ data, meta }`, `Location` on 201); own anything that differs between versions (field names, response shape) | Hold business rules, run queries, import repositories, models or the ORM |
| **Joi schemas (versioned)** | Shape and format of body, query and params ([§5.1](#51-request-validation-joi)) | Check anything that needs the database |
| **Business services** | All rules (listed below); call repositories through interfaces; throw typed `DomainError`s | Know about HTTP (`req`, `res`, status codes), import the ORM, models or SQL |
| **Repositories (db services)** | Every query; pagination, filtering, sorting and aggregation in SQL; return plain typed objects; set `updated_at`; translate database errors into neutral errors (e.g. unique violation on email) | Contain business rules, return ORM entities, load all rows to filter in memory |
| **Models** | Table definitions matching `schema.sql`: UUID ids, `BIGINT` minor units, composite foreign key on `(country_code, currency_code)`, case-insensitive unique email, trigram indexes, the agreed index names | Contain behaviour |
| **Domain** | Pure helpers and types used by services; error classes | Import anything from other layers |

**Rules that live in the business services:**
- Currency comes from the country and is never accepted from the client.
- A country change to a different currency requires a new salary in the same request.
- Names are trimmed; emails are trimmed and lower-cased.
- The email must be unique (checked first; a database unique violation from a race is also mapped to `EMAIL_TAKEN`).
- The salary is within its upper bound for the currency (1,000,000,000 major units, so it needs `minor_unit`): the new country's currency on a country change, otherwise the employee's current currency.
- `hiredOn` is not later than UTC today + 1 day.
- The job title and country exist; list filters refer to existing countries, departments and job titles. (No department/job-title match check: see §5.1.)
- An unknown country code in the path (`GET /insights/countries/{code}`) is `NOT_FOUND`; an unknown value in a list filter is `VALIDATION_ERROR`.
- `sort=salary` requires a country filter (`SORT_REQUIRES_COUNTRY`).
- USD figures: the repository returns exact, unrounded converted aggregates; the service rounds once (half away from zero) and attaches `ratesAsOf`, the **earliest** `as_of_date` among the rates used, so the label never overstates how fresh the rates are. Every currency must have a rate; a missing rate is a data error (500, logged), never a silently skipped country.
- Dashboard counts: `countries` and `departments` in the summary count those with at least one active employee.
- Insights statistics (headcount, min, max, average, median) and the small-sample flag (headcount below 3).
- Status change is idempotent: setting the current status returns the employee unchanged.

## 4. Import rules (reviewer checklist)

| # | Rule |
|---|------|
| 0 | `server.ts`, `app.ts` and `container.ts` are the composition root: the only files allowed to import every layer, to wire them together. |
| 1 | `routes/` imports only `controllers/vN/` (and the unversioned `controllers/health.controller.ts`), `controllers/vN/validators/` and `middleware/`. |
| 2 | Controllers never import `db/` (models, repositories, client) or the ORM. |
| 3 | Controllers never import from another version's folder (`controllers/v1` ↛ `controllers/v2`). If two versions ever need the same helper, it moves to `controllers/shared/`, which holds no version-specific shape. |
| 4 | Services never import from `controllers/`, `routes/`, `middleware/` or `express`. |
| 5 | Services never import `db/models` or the ORM; they use repositories only through the interfaces in `domain/repositories.ts`. |
| 6 | Repositories never import `services/` or `controllers/`. |
| 7 | Models import only the ORM. |
| 8 | `domain/` imports nothing from the other layers. |
| 9 | `middleware/` imports only `domain/errors`, `lib/` and `config/` (plus Joi in `validate.ts`); never services, repositories or models. |
| 10 | Joi is imported only in `controllers/vN/validators/`, `middleware/validate.ts` and `config/`. Zod is never imported by the API. |
| 11 | Each controller function calls exactly one service method. |

Rules 0–10 are enforced in CI by **dependency-cruiser** (`.dependency-cruiser.cjs`); rule 11 is checked in review. `GET /health` follows the same layers: route → `health.controller` → `health.service` → `health.repository`.

## 5. Cross-cutting

### 5.1 Request validation (Joi)
- **Joi on the API, Zod in the browser.** The API's Joi schemas are the authority; the form keeps its Zod rules for instant feedback, and server errors are shown on the matching field ([ADR 0002](../adr/0002-layered-architecture.md)).
- **Where:** `controllers/vN/validators/<resource>.schema.ts`, versioned with the controllers because the request shape can differ between versions.
- **Three middlewares** in `middleware/validate.ts`, attached by the routes:

  | Middleware | Validates | Writes to | Options |
  |------------|-----------|-----------|---------|
  | `validateParams(schema)` | Path parameters (`id`, country `code`) | `req.valid.params` | `convert: true` |
  | `validateQuery(schema)` | Query parameters | `req.valid.query` | `convert: true` (query values arrive as strings); defaults applied |
  | `validateBody(schema)` | JSON body | `req.valid.body` | `convert: true` so strings are trimmed before their length and format checks, but every non-string field is declared `.strict()`, so nothing is coerced (a string `"5000"` is not a salary). `hiredOn` is validated as a `YYYY-MM-DD` **string** and never turned into a JavaScript `Date`, so no time zone can shift it |

  All three use `abortEarly: false` (**every** failing field is reported), `allowUnknown: false` and `stripUnknown: false`. **Unknown fields in a body or query string are rejected with 400**, never silently dropped (e.g. `?contry=IN`). `req.valid` is typed; Express 5's `req.query` is read-only, so nothing is written back to it.
- **Error mapping:** every Joi detail becomes one entry in `error.details.fields`, **one message per field** (the first rule that failed for it), all failing fields listed:
  `{ "error": { "code": "VALIDATION_ERROR", "message": "Some fields are invalid.", "details": { "fields": { … } } } }`. Messages are rewritten in plain language.
- **Forbidden keys get explicit messages:**
  - `currency` and `currencyCode`: "Currency is set from the country and can't be sent."
  - `department` and `departmentId` on create and update: "Department comes from the job title."
  - `status` on `PATCH /employees/{id}`: "Use PUT /employees/{id}/status to change status."

**Where each rule is checked:**

| Joi checks (shape and format, no database) | Services check (needs the database or other fields) |
|--------------------------------------------|-----------------------------------------------------|
| Required fields on create; at least one field on update | Email not used by another employee |
| Types: strings, integers (strict, never coerced), `hiredOn` as a `YYYY-MM-DD` string that is a real calendar date | Job title exists |
| `fullName` 1–100 chars after trimming; `email` format, max 254 | Country exists; currency set from it |
| `salaryMinor` a positive integer | Salary at most 1,000,000,000 **major** units, using the currency's `minor_unit` |
| `hiredOn` a valid `YYYY-MM-DD` from 1970-01-01 | `hiredOn` not later than **UTC today + 1 day** (uses the injected clock) |
| Enums: `status`, `sort`, `order`, `groupBy`, `pageSize` 20/50/100 | A country change to another currency requires a salary |
| Patterns: country code `^[A-Z]{2}$`, `id` is a UUID | `sort=salary` requires `country` |
| Unknown or forbidden keys in body and query rejected | Filter values refer to existing rows; status change is idempotent |

There is **no** department/job-title match check in the services: the department is never accepted in a body, and in list filters a department and job title that don't belong together are valid and return no rows (as the contract says).

### 5.2 Dates and times
- **`hiredOn`** is a calendar date: stored as `DATE`, sent and received as plain `YYYY-MM-DD`, with **no time-zone conversion** anywhere. "Not in the future" allows up to **UTC today + 1 day**, so a hire dated "today" in India (ahead of UTC) is never rejected.
- **Timestamps** (`createdAt`, `updatedAt`, `deactivatedAt`) are stored as `TIMESTAMPTZ` and sent in UTC (ISO 8601 with `Z`). The browser converts them to local time for display.

### 5.3 Errors
- `domain/errors.ts` defines `DomainError(code, message, fields?)`. Services throw it; they never choose HTTP status codes.
- `middleware/error-handler.ts` is the only place that maps codes to statuses:
  - `VALIDATION_ERROR` and `SORT_REQUIRES_COUNTRY` → 400
  - `NOT_FOUND` → 404
  - `EMAIL_TAKEN` → 409
  - anything else → 500 `INTERNAL_ERROR`, logged with the request ID, with no internals in the response
- `validate.ts` turns Joi failures into a `DomainError('VALIDATION_ERROR', …, fields)` and passes it to `next`, so every 400 goes through the same handler.
- Malformed JSON and an oversized body from the body parser are mapped to 400 `VALIDATION_ERROR`, and unknown routes to 404 `NOT_FOUND`.
- Express 5 forwards errors from `async` handlers to the error handler on its own, so no async wrapper is needed.

### 5.4 Config, logging, database
- **Health:** `GET /health` (outside `/api/v1`, outside the auth slot) returns `200 { "status": "ok" }` when `SELECT 1` succeeds within a short timeout, and `503` otherwise, for the hosting platform's health check.
- **HTTP basics:** helmet sets security headers; CORS allows only `CORS_ORIGIN` (the web app); JSON bodies are capped at 100 kB.
- **Config:** `DATABASE_URL`, `PORT`, `NODE_ENV`, `LOG_LEVEL`, `CORS_ORIGIN`, validated with Joi at startup. The app refuses to start with bad config. `.env.example` documents each variable.
- **Logging:** Pino as structured JSON with a request ID on every line. Request bodies are never logged, because they contain salaries and emails.
- **Database:** one pool created in `db/client.ts`, shared through `container.ts`, and closed on shutdown.
- **Money from the driver:** PostgreSQL returns `BIGINT` and `NUMERIC` as strings. Repositories convert `BIGINT` to `number` (safe, because the salary cap keeps values under 2⁵³) and keep `NUMERIC` exact until the service rounds.
- **Migrations:** `drizzle-kit generate` writes SQL migrations into `db/migrations/` from the Drizzle models; one custom migration creates the `pg_trgm` extension. They run with `npm run db:migrate` before the app starts, in every environment. An integration test checks that the migrated database matches `schema.sql`: tables, constraints and index names.

### 5.5 Seed script
`db/seed/` follows [`seed-data.md`](../data-model/seed-data.md):
- `generator.ts` is a pure function from a fixed seed to 10,000 rows (unit-tested).
- `writer.ts` inserts the reference data first (on natural keys), then resolves job-title names to their database IDs, because those IDs are `GENERATED ALWAYS AS IDENTITY` and can't be chosen by the seed. It then inserts employees in batches of 1,000, all in one transaction, with `ON CONFLICT DO NOTHING`. Every currency gets an exchange rate.
- Because the UUIDs are deterministic, running the seed twice changes nothing; `--reset` empties the employees table first.
- The seed writes through the database layer (models and client), not the HTTP API. The database constraints still guard it.

## 6. Versioning: adding v2 later

1. **Add the controller folder:** `controllers/v2/employees.controller.ts` plus `controllers/v2/validators/employees.schema.ts`. Only the resources that change need a v2 file; the others stay on v1 until they change.
2. **Mount it in the existing route file:** `routes/employees.routes.ts` mounts `/v1/employees` → v1 and `/v2/employees` → v2.
3. **Reuse services and repositories unchanged:** the v2 controller calls the same service methods and maps their plain results to the v2 shape. Renamed fields or a different envelope are controller concerns only.
4. **When v2 needs different behaviour** (not just a different shape), never copy the service:
   - **Option A, preferred:** add a new, behaviour-named method to the same service (e.g. `searchEmployees` alongside `listEmployees`). Both methods share private helpers and the same repositories. v1 keeps calling the old method until v1 is retired.
   - **Option B:** add an explicit option to the existing method (e.g. `{ includeInactiveInCounts: true }`), when the difference is a small switch.
   - The service never checks the API version. It exposes behaviours, and each controller picks the one it needs.
5. **Retire v1:** add `Deprecation` and `Sunset` headers in the v1 controllers. Once v1 is removed, delete `controllers/v1` and any service methods only v1 used.
