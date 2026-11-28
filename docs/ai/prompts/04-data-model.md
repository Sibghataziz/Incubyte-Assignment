# Prompts – 04 Data model

Branch: `docs/data-model` · Output: [`docs/data-model/`](../../data-model/)
Selected prompts; key decisions only.

### 1. Currency storage
**Prompt:** store salaries in local currency with a currency code rather than USD so exchange rate changes don't trigger recomputations across existing records, deriving USD at query time from a dated rate table.

**Outcome:** local currency set as the source of truth, converted to USD at query time from a dated exchange-rate table.

**My decision:** store salaries in local currency with their currency code; USD is only ever derived

### 2. Model constraints & ER diagram
**Prompt:** design a **6-table** data model (`currencies`, `exchange_rates`, `countries`, `departments`, `job_titles`, `employees`) with an **ER diagram**, using **UUIDs** for employee IDs, enforcing that each **job title belongs to one department**, and including seed data for **5 countries** (India, United States, United Kingdom, Germany, UAE).

**Outcome:** ER diagram and six-table overview built on those constraints: reference tables for the fixed lists, department derived from the job title, and currency stored with the salary and tied to the country.

**My decision:** accepted the six-table model; department is never stored twice, so it can't disagree with the title.

### 3. Keep logic out of the database
**Prompt:** "why do we need to create functions to update the updated_at? We can add that inside the service layer when updating the employees."
**Outcome:** removed the database trigger and function; `updated_at` is set in one repository function.
**My decision:** business logic stays in TypeScript, where it's visible and unit-tested; the database only enforces data integrity (keys, checks, uniqueness).

### 4. Index naming
**Prompt:** "for all index names follow this rule: country_code_asc_salary_minor_asc is a better name instead of English descriptions"
**Outcome:** every index renamed to its columns and sort directions, with `_unique` and `_trgm` suffixes.
**My decision:** index names describe exactly what they cover, so a query plan is readable without opening the schema.

### 5. Money rules and seed data
**Prompt:** "continue with the money rules and the seed data spec, then I will verify the logic"
**Outcome:** `money-rules.md` (storage, API format, validation, USD conversion, aggregation, sorting, display) and `seed-data.md` (5 countries with fixed rates, 7 departments and 20 job titles by level, salary ranges per country, deterministic generation, re-runnable inserts, automated checks).
**My decision:** accepted both; the API also rejects salary sorting without a country filter, so the rule doesn't depend on the UI.
