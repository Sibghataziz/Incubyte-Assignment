# Testing Strategy

Test-first, fast and deterministic. Business rules are written test-first (red → green → refactor), and each layer is tested at the cheapest level that proves it works.

**Runner:** Vitest, with two projects: `unit` (no I/O, runs in seconds) and `integration` (real PostgreSQL).
**Also:** dependency-cruiser checks the import rules, and the contract tests use the OpenAPI response validator.
**Database for tests:** a separate local PostgreSQL 16 database, `acme_test` (created by `scripts/create-databases.sql`), migrated once per run and reset between tests.

## By layer

| Layer | Test type | Real | Mocked / faked | What's covered |
|-------|-----------|------|----------------|----------------|
| `domain/` (money, normalise, dates, errors) | Unit | Everything | Nothing | Minor/major units, USD conversion and round-once, upper bound per minor unit, email lower-casing, name trimming, `hiredOn` limit of UTC today + 1 day with a fixed clock (including the India-ahead-of-UTC case) |
| Joi schemas (`controllers/vN/validators/`) | Unit, table-driven | Joi | Nothing | See [Joi schemas](#joi-schemas) below |
| `middleware/validate.ts` | Unit | Joi, middleware | Fake `req`/`res`/`next` | `validateBody`, `validateQuery`, `validateParams` each write to their own `req.valid` key; all failing fields collected, one message per field; unknown body and query fields → 400; body strings trimmed but numbers never coerced; query and params converted; invalid Joi input reaches the error handler as `VALIDATION_ERROR` |
| `middleware/error-handler.ts` | Unit | Middleware | Fake `res` | Each `DomainError` code → status + envelope; unknown error → 500 with no internals; malformed JSON → 400 |
| Business services | Unit | Service + domain | **In-memory fake repositories** implementing the interfaces in `domain/repositories.ts`, and a fixed clock | Every rule in the architecture doc, e.g. currency from country, country change needs a salary, salary cap against the current or new currency, `hiredOn` limit, email taken (including the race mapping), salary-sort rule, unknown filter values (`VALIDATION_ERROR`) vs unknown path country (`NOT_FOUND`), idempotent status change (no `updatedAt` change), small-sample flag, round-once, `ratesAsOf` = earliest rate date |
| Controllers (v1) | Unit | Controller | Service stub | Calls exactly one service method with the mapped input; status codes, `{ data, meta }`, `Location` on 201, `totalPages` |
| Repositories | Integration | Repository + PostgreSQL | Nothing | Paging with the `id` tie-breaker (no repeats or gaps across pages), each filter, search with `%` and `_` treated literally, status counts ignoring the status filter, aggregates and median against hand-computed fixtures, **an even-row-count median that pins rounding** (see below), salary returned as a `number`, `updated_at` set on update, unique violation raised as `UniqueViolation` |
| Migrations | Integration | Migrated database | Nothing | Tables, columns, constraints and **index names** match `docs/data-model/schema.sql` |
| Seed | Unit + integration | Generator; then generator + PostgreSQL | Nothing | Generator: same seed → identical rows (hash), 10,000 rows, per-country split, salaries inside ranges, currency matches country. Writer: job titles resolved by name, every currency has a rate, running twice leaves the same data, `--reset` works |
| API end to end | Integration | Express app (`app.ts`) + services + repositories + PostgreSQL | Nothing | A few happy paths and key failures per endpoint, using Supertest. **`salary.amountMinor` is a JSON number, not a string.** Timestamps end in `Z`; `hiredOn` is a plain date. `GET /health` returns 200 with the database up, and 503 when the app is built with a health repository that fails |
| Contract | Integration | Same as end to end | Nothing | Every response body validated against `docs/api/openapi.yaml` with the OpenAPI response validator, so the code can't drift from the contract |
| Performance | Manual script, results committed | Full stack + seeded 10,000 rows | Nothing | p95 of list and insight endpoints < 300 ms; `EXPLAIN ANALYZE` of the main queries recorded |

## Joi schemas
Table-driven unit tests for each schema file. Each case is an input and the expected `details.fields` keys:
- **A valid example passes**, and defaults are applied (`status=active`, `sort=name`, `page=1`, `pageSize=20`).
- **One case per rule**: missing required field, wrong type, too long (after trimming), non-positive or non-integer salary, string salary in a body (strict), `hiredOn` not in `YYYY-MM-DD` form or not a real date (e.g. `2026-02-30`) or before 1970-01-01, bad enum value, bad country pattern, bad UUID, `pageSize` 25. ("Not later than UTC today + 1 day" is a service rule, tested there.)
- **Trimming**: `" Aarav Sharma "` is accepted and comes out trimmed; `hiredOn` comes out as the same string, not a `Date`.
- **Several errors at once** are all reported (`abortEarly: false`).
- **Forbidden keys** return their explicit messages: `currency`, `currencyCode`, `department`, `departmentId`; `status` on `PATCH`.
- **Unknown keys** in bodies and query strings are rejected, never stripped (e.g. `?contry=IN` → 400).
- **Empty `PATCH` body** is rejected.

## Pinned money tests
- **Salary is a number:** the API test reads `salary.amountMinor` from `GET /employees/{id}` and asserts `typeof === 'number'` and the exact value (the driver returns `BIGINT` as a string, so this catches a missing conversion).
- **Even-row-count median:** a fixture with two salaries of `100` and `101` minor units in one group. `percentile_cont` gives `100.5`, and the test pins the rounded result at `101` (PostgreSQL `round()` on `NUMERIC`, half away from zero, applied once). A second case, `100` and `102`, must give exactly `101` (no rounding needed).

## Rules
- **Fast:** unit tests touch no network, file system or clock. Integration tests share one migrated database and reset tables between tests.
- **Deterministic:** fixed seeds for any random data; time is injected (a clock function) wherever "today" matters (`hiredOn` not in the future); no sleeps.
- **Independent:** tests don't depend on order; each integration test sets up its own rows.
- **Test-first in the history:** a `test: … (red)` commit before the `feat: … (green)` commit for every business rule.
