# Request Flow

Two requests traced through every layer, from [the architecture](README.md). Each step names the file it runs in.

## 1. `GET /api/v1/employees` with filters and pagination

```
GET /api/v1/employees?country=IN&status=active&q=sha&sort=salary&order=desc&page=2&pageSize=20
```

```mermaid
sequenceDiagram
    participant Client
    participant MW as middleware
    participant Route as routes/employees
    participant Ctl as controllers/v1/employees
    participant Svc as services/employees
    participant Repo as db/repositories/employees
    participant DB as PostgreSQL
    Client->>MW: GET /api/v1/employees?…
    MW->>Route: request-id, logger, auth slot
    Route->>Route: validateQuery(v1 schema) with Joi
    Route->>Ctl: list(req)
    Ctl->>Svc: listEmployees(query)
    Svc->>Repo: countries.exists('IN')
    Svc->>Repo: employees.findPage(filters, sort, page)
    Repo->>DB: one page + total + status counts (SQL)
    DB-->>Repo: rows
    Repo-->>Svc: plain objects
    Svc-->>Ctl: { items, total, statusCounts }
    Ctl-->>Client: 200 { data, meta }
```

| # | Layer (file) | What happens |
|---|--------------|--------------|
| 1 | `app.ts` → `middleware/request-id.ts`, `request-logger.ts` | Request ID attached; request logged (no body) |
| 2 | `routes/index.ts` → `middleware/auth.ts` | Auth slot (pass-through in v1) |
| 3 | `routes/employees.routes.ts` | `GET /v1/employees` → `validateQuery(v1.listEmployeesQuery)` → `employeesV1.list` |
| 4 | **Joi** (`validateQuery` in `middleware/validate.ts` + `controllers/v1/validators/employees.schema.ts`) | Converts `page`, `pageSize` to numbers. Checks `country` matches `^[A-Z]{2}$`, `status`/`sort`/`order` are allowed values, `pageSize` ∈ 20/50/100, `q` ≤ 100 chars. Applies defaults. **Unknown query parameters → 400.** Result stored on `req.valid.query` |
| 5 | `controllers/v1/employees.controller.ts` → `list` | Reads `req.valid.query` and maps the v1 query to a version-independent `ListEmployeesQuery`: `{ filters: { countryCode: 'IN', status: 'active', search: 'sha' }, sort: { field: 'salary', direction: 'desc' }, page: { number: 2, size: 20 } }`. Calls `employeesService.listEmployees(query)`, its only service call |
| 6 | `services/employees.service.ts` → `listEmployees` | **Rules:** `sort=salary` needs a country, which is present here (else throws `SORT_REQUIRES_COUNTRY`). Trims `q` and ignores it if empty. Checks that country `IN` exists through `countriesRepository.exists` (else `VALIDATION_ERROR` on `country`); does the same for `departmentId` and `jobTitleId` when sent (small primary-key lookups). Calls `employeesRepository.findPage(filters, sort, page)` |
| 7 | `db/repositories/employees.repository.ts` → `findPage` | **One round trip:** selects the page with joins to `job_titles`, `departments` and `countries`. Filter: `status = 'active' AND country_code = 'IN' AND (full_name ILIKE '%sha%' OR email ILIKE '%sha%')`, with `%` and `_` in `q` escaped. Order: `salary_minor DESC, id ASC` (tie-breaker), `LIMIT 20 OFFSET 20`. Also returns `count(*)` for the same filters, and active/inactive counts for the same filters **without** the status filter (`count(*) FILTER (WHERE status = …)`). Uses `status_asc_country_code_asc`, `country_code_asc_salary_minor_asc` and the trigram indexes. Converts `BIGINT` to `number` and returns plain objects |
| 8 | `services/employees.service.ts` | Returns `{ items, total, statusCounts }`, with no HTTP shape |
| 9 | `controllers/v1/employees.controller.ts` | Builds the v1 response: `200 { data: items.map(toV1Summary), meta: { page: 2, pageSize: 20, total, totalPages: ceil(total / 20), statusCounts } }` |
| ✕ | `middleware/error-handler.ts` | If a step throws: Joi failure or `VALIDATION_ERROR` → 400 with every failing field; `SORT_REQUIRES_COUNTRY` → 400; anything unexpected → 500 `INTERNAL_ERROR` |

**What never happens:** the controller never builds SQL, the service never sees `req` or `res`, and no layer loads all 10,000 rows.

## 2. `PATCH /api/v1/employees/{id}`: country change

An employee in India (INR) is moved to the United States (USD).

**Request A, missing salary (rejected):**
```
PATCH /api/v1/employees/3f1c2a9e-7b4d-4c1e-9a2f-5d6e7f8a9b0c
{ "countryCode": "US" }
```

**Request B, with salary (accepted):**
```
PATCH /api/v1/employees/3f1c2a9e-7b4d-4c1e-9a2f-5d6e7f8a9b0c
{ "countryCode": "US", "salaryMinor": 14200000 }
```

| # | Layer (file) | What happens |
|---|--------------|--------------|
| 1 | Middleware, auth slot | As above |
| 2 | `routes/employees.routes.ts` | `PATCH /v1/employees/:id` → `validateParams(v1.employeeIdParams)` → `validateBody(v1.updateEmployeeBody)` → `employeesV1.update` |
| 3 | **Joi** (`validateParams`) | `id` must be a UUID, else 400. Result on `req.valid.params` |
| 4 | **Joi** (`validateBody`) | Object with at least one field, all optional. `countryCode` matches `^[A-Z]{2}$`; `salaryMinor` is a positive integer (strict: no strings); strings such as `fullName` are trimmed before their checks. **Rejects** `currency`/`currencyCode`, `department`/`departmentId` and `status` with explicit messages, and any other unknown key. With `abortEarly: false`, every failing field is listed, one message each. Both A and B pass. Result on `req.valid.body` |
| 5 | `controllers/v1/employees.controller.ts` → `update` | Reads `req.valid.params.id` and `req.valid.body`; calls `employeesService.updateEmployee(id, patch)`, its only service call |
| 6 | `services/employees.service.ts` → `updateEmployee` | a. `employeesRepository.findById(id)`, else `NOT_FOUND`<br>b. Normalises `fullName`/`email` if sent<br>c. `countryCode` sent → `countriesRepository.findByCode('US')`, else `VALIDATION_ERROR` on `countryCode`<br>d. **New currency (USD) ≠ current (INR)**:<br>  **A:** no `salaryMinor` → throws `VALIDATION_ERROR` `{ salaryMinor: "Enter the salary in the new country's currency." }` and stops<br>  **B:** salary sent → checks it against USD's upper bound (1,000,000,000 × 10^`minor_unit`)<br>  (A salary sent **without** a country change is checked against the employee's current currency.)<br>e. Job title sent → checks it exists; `hiredOn` sent → checks it's not later than UTC today + 1 day<br>f. Email changed → `employeesRepository.emailTaken(email, excludeId)` → `EMAIL_TAKEN`<br>g. `employeesRepository.update(id, { countryCode: 'US', currencyCode: 'USD', salaryMinor: 14200000 })`; the currency always comes from the country |
| 7 | `db/repositories/employees.repository.ts` → `update` | `UPDATE employees SET country_code, currency_code, salary_minor, updated_at = now() WHERE id = $1 RETURNING …` plus joins. The composite foreign key would reject a mismatched currency anyway. A unique violation on email (race) is raised as a neutral `UniqueViolation('email')`, which the service maps to `EMAIL_TAKEN` |
| 8 | `controllers/v1/employees.controller.ts` | **B:** `200 { data: toV1Employee(updated) }` |
| ✕ | `middleware/error-handler.ts` | **A:** `400 { error: { code: "VALIDATION_ERROR", message: "Some fields are invalid.", details: { fields: { salaryMinor: "Enter the salary in the new country's currency." } } } }` |

**Why it's split this way:** Joi can tell `countryCode` is shaped correctly, but only the service can know that US uses a different currency from the employee's current INR. That needs the database, so it's a business rule.
