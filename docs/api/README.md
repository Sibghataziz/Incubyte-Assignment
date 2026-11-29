# API Contract

REST + JSON API between the React app and the Node/Express backend. The full machine-readable contract is [`openapi.yaml`](openapi.yaml) (OpenAPI 3.1). This page summarises the conventions and shows how each endpoint maps to the UI and the data model.

## Conventions

| Topic | Rule |
|-------|------|
| Base path | `/api/v1`; `GET /health` sits outside it |
| Format | JSON, `camelCase` field names |
| Dates and timestamps | `hiredOn` is a plain `YYYY-MM-DD` date with no time-zone conversion and must be no later than UTC today + 1 day. Timestamps (`createdAt`, `updatedAt`, `deactivatedAt`) are stored and sent in UTC (ISO 8601); the browser converts them for display |
| Unknown fields | Unknown fields in a request body or query string are rejected with `400 VALIDATION_ERROR` |
| Single resource | `{ "data": { … } }` |
| List | `{ "data": [ … ], "meta": { page, pageSize, total, totalPages, … } }` |
| Error | `{ "error": { "code", "message", "details"? } }`; validation errors list the failing fields |
| Money | `{ "amountMinor": 185000000, "currency": "INR" }`: integer minor units plus currency ([money rules](../data-model/money-rules.md)) |
| Converted USD | Always returned with `ratesAsOf` so the UI can show "Indicative · rates as of …" |
| Auth | None in v1 (single trusted user); every route sits behind one middleware slot where auth can be added |

## Pagination, filtering and sorting (`GET /employees`)

| Parameter | Values | Default | Notes |
|-----------|--------|---------|-------|
| `page` | integer ≥ 1 | `1` | A page past the end returns an empty `data` with the real `total` |
| `pageSize` | `20`, `50`, `100` | `20` | Matches the page-size picker |
| `q` | up to 100 chars | — | Case-insensitive "contains" on name **or** email (trigram indexes); trimmed, empty ignored; `%` and `_` matched literally |
| `country` | country code, e.g. `IN` | — | |
| `departmentId` | integer | — | Filters through the job title's department |
| `jobTitleId` | integer | — | |
| `status` | `active`, `inactive`, `all` | `active` | Default matches the UI's default list |
| `sort` | `name`, `salary` | `name` | `salary` **requires** `country`, otherwise `400 SORT_REQUIRES_COUNTRY`. Ties broken by `id`, so paging never repeats or skips a row |
| `order` | `asc`, `desc` | `asc` | |

Paging and filtering always run in the database; the API never loads all rows. Unknown filter values (a country, department or job title that doesn't exist) return `400`; a department and job title that don't belong together are valid and return no rows. `meta.statusCounts` gives active and inactive counts for the current filters (ignoring `status`), for the "9,812 active · 188 inactive" subtitle.

## Endpoints → screens → tables

| Endpoint | Used by | Reads / writes |
|----------|---------|----------------|
| `GET /countries` | Country filter, employee form, country switcher | `countries`, `currencies` |
| `GET /departments` | Department and job-title filters; form (titles narrowed by department) | `departments`, `job_titles` |
| `GET /employees` | Employees list | `employees` + joins |
| `GET /employees/{id}` | Edit form (pre-fill) | `employees` + joins |
| `POST /employees` | Add employee | `employees` |
| `PATCH /employees/{id}` | Edit employee | `employees` |
| `PUT /employees/{id}/status` | Deactivate and reactivate dialogs (`{ "status": "inactive" }` / `{ "status": "active" }`) | `employees.status`, `deactivated_at` |
| `GET /insights/summary` | Dashboard stat cards | `employees`, `exchange_rates` |
| `GET /insights/countries` | Dashboard "Pay by country" table and USD chart | `employees`, `countries`, `exchange_rates` |
| `GET /insights/departments` | Dashboard "Pay by department" (USD) | `employees`, `job_titles`, `departments`, `exchange_rates` |
| `GET /insights/countries/{code}` | Country insights (stats + breakdown) | `employees`, `job_titles`, `departments` |
| `GET /health` (outside `/api/v1`) | Hosting platform health check: `200` when the database is reachable, `503` otherwise | None (a connection check) |

## Status codes

| Code | When |
|------|------|
| `200` | Read, update or status change succeeded |
| `201` | Employee created (`Location` header points to it) |
| `400` | Invalid query or body, including malformed JSON (`VALIDATION_ERROR`, `SORT_REQUIRES_COUNTRY`) |
| `404` | Unknown employee ID or country code (`NOT_FOUND`) |
| `409` | Email already used by another employee (`EMAIL_TAKEN`) |
| `500` | Unexpected server error (`INTERNAL_ERROR`); no internals in the message |
| `503` | `GET /health` only: the database is not reachable |

## Write rules
- **Currency is never sent by the client.** The API sets it from the country, so it always matches.
- **Changing country to one with a different currency requires a new salary in the same request**, so ₹18,50,000 can never silently become $18,50,000.
- **The department is never sent.** It comes from the job title; the form uses the department only to narrow the title list.
- **Input is normalised:** names are trimmed; emails are trimmed and lower-cased before saving.
- **Status has its own endpoint, `PUT /employees/{id}/status`.** It is never changed through `PATCH /employees/{id}`, so saving the edit form can't deactivate anyone; deactivating stays a deliberate, confirmed action.
- **Status changes are idempotent.** Setting the status an employee already has returns `200` with no change, so a retried request is harmless.
- **`PATCH` is partial:** only the fields sent are validated and changed; the repository sets `updatedAt`.
- **Deactivated employees can still be edited** (e.g. to correct a typo) and stay inactive.
- **Last write wins.** With a single user there is no version check on updates.
