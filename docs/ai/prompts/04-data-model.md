# Prompts – 04 Data model

Branch: `docs/data-model` · Output: [`docs/data-model/`](../../data-model/)
Selected prompts; key decisions only.

### 1. Currency storage
**Prompt:** store salaries in local currency with a currency code rather than USD so exchange rate changes don't trigger recomputations across existing records, deriving USD at query time from a dated rate table.

**Outcome:** local currency set as the source of truth, converted to USD at query time from a dated exchange-rate table.

**My decision:** store salaries in local currency with their currency code; USD is only ever derived

### 2. Model constraints & ER diagram
**Prompt:** design a **6-table** data model (`countries`, `departments`, `job_titles`, `employees`, `salaries`, `exchange_rates`) with an **ER diagram**, using **UUIDs** for employee IDs, enforcing that each **job title belongs to one department**, and including seed data for **5 countries** (India, United States, United Kingdom, Germany, UAE).

**Outcome:** ER diagram and six-table overview built on those constraints: reference tables for the fixed lists, department derived from the job title, and currency stored with the salary and tied to the country.

**My decision:** accepted the six-table model; department is never stored twice, so it can't disagree with the title.