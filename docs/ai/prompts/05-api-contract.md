# Prompts – 05 API contract

Branch: `docs/api-contract` · Output: [`docs/api/`](../../api/)
Selected prompts; key decisions only.

### 1. Define the contract

**Prompt:** "Define the API contracts to match the UI requirements, keeping the data models aligned with proper pagination and filtering"

**Outcome:** OpenAPI 3.1 spec with 12 operations (reference lists, employees, insights) and a conventions page mapping each endpoint to its screen and tables; server-side paging (`page`, `pageSize` 20/50/100), filters (`q`, `country`, `departmentId`, `jobTitleId`, `status` defaulting to active), and sorting where `salary` requires a country.

**My decision:** accepted; money stays in minor units with its currency, currency is never sent by the client, and every USD figure carries `ratesAsOf`.

### 2. Final review before locking the contract

**Prompt:** "please check all once again, thoroughly, before I review it as we can not come back to the flow once again—and fix these issues: (1) prevent a country change that switches currency from silently reinterpreting salary without a new salary in the same request (returning `400` on `salary` with `"Enter the salary in the new country's currency"`), (2) break sort ties by `id` so paging never repeats or skips rows, (3) trim and lower-case emails and trim names to match the case-insensitive unique index, (4) return `400` for unknown country, department, or job title filters while returning empty results when a valid department and job title do not belong together, (5) treat `%` and `_` in search as literal characters, ignore empty searches, and return `400` on malformed JSON, and (6) state that `department` is never sent by the client (derived from job title) and last write wins for a single user."

**Outcome:** checked every endpoint against the flows, wireframes, UI states, components, schema, money rules and seed spec. Found and fixed: changing country could silently reinterpret a salary in a new currency; sorting had no tie-breaker, so paging could repeat or skip rows; email and name normalisation, unknown filter values, search wildcards and malformed JSON were unspecified.

**My decision:** a currency change requires a new salary in the same request; ties are broken by `id`; emails are lower-cased, names trimmed; unknown filter values return `400`; last write wins for a single user.

### 3. One endpoint for status

**Prompt:** "why do we require 2 APIs for reactivate and deactivate? A single API can handle both, correct me if I am wrong" → "yes, we need a different API, not include with the update API"

**Outcome:** replaced `POST /deactivate` and `POST /reactivate` with `PUT /employees/{id}/status` (`{ "status": "inactive" | "active" }`), idempotent; `PATCH /employees/{id}` rejects a `status` field.

**My decision:** one status endpoint, kept separate from the edit endpoint, so saving the form can never change an employee's status.