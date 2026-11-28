# Salary Management – Requirements

**Author:** Md Sibghat Aziz · **Status:** v1, written before implementation · **Date:** 2026-11-28

## 1. Goal
ACME's HR team manages salaries for **10,000 employees across multiple countries** in Excel. This is slow, error-prone, and makes it hard to answer "how does the organisation pay people?" Build a web app that lets the **HR Manager** keep salary records accurate and answer pay questions in seconds.

**Success looks like:** HR finds any employee in a couple of seconds, keeps their records up to date, and sees how pay compares by country, job title and department.

## 2. Persona & the questions they ask
**HR Manager:** a single, trusted internal user.
1. What do we pay in a country? (headcount, min, max, average, median)
2. What do we pay a job title or department within a country?
3. How does pay compare across countries? (indicative figures in USD)

## 3. In scope
| # | Feature | Answers |
|---|---------|---------|
| F1 | **Employee directory:** server-side pagination, search by name or email, filters (country, department, job title, status), sorting; filter state kept in the URL | Find anyone fast |
| F2 | **Add / edit / deactivate employee** with validation (required fields, unique email, salary > 0, currency derived from country). Deactivation is a soft delete, so there are no hard deletes. | Keep records accurate |
| F3 | **Country insights:** headcount, min, max, average, median (local currency), plus breakdowns by job title and department within a country | Q1, Q2 |
| F4 | **Org overview in USD:** headcount and pay by country, converted with a fixed, dated rate table and labelled "indicative, as of <date>". Different currencies are never added together without conversion. | Q3 |
| F5 | **Dashboard:** key totals, and pay by country and department | Overview at a glance |
| F6 | **Seed script:** exactly 10,000 realistic employees, the same data on every run (fixed random seed), batched inserts, safe to run twice | Required; also used to test performance |
| F7 | **Delivery:** deployed app, video demo, CI that runs the tests on every push, Docker Compose for local setup | Required |

## 4. Deliberately out of scope
| Left out | Why |
|----------|-----|
| **Salary change history** | v1 keeps the current salary only; edits update it in place. History changes the data model (effective dates, an append-only table) and adds UI. The schema leaves room for a `salary_changes` table as the first follow-up. |
| **CSV export** | The brief asks HR to manage and query data in the app. Export can be added later on top of the existing filtered list query. |
| **Login, roles, SSO** | One trusted persona. This is the first thing to add before using real data, and the design leaves a middleware slot for it. |
| **Payroll:** net pay, tax, deductions, payslips | Each country has its own tax and statutory rules, so payroll is effectively a separate product. This tool records and analyses pay; it does not run it. |
| **Bonus, equity, allowances, benefits** | Annual base salary keeps comparisons fair. Total compensation is a natural next step. |
| **CSV / Excel import** | Real HR spreadsheets are messy: inconsistent columns, duplicate people, bad values. Doing import properly is a mini-project of its own. The seed script loads the data for v1, and import is first on the roadmap. |
| **Company-wide audit log of who changed what** | Without logins there is no "who" to record. |
| **Live exchange rates** | Reports would change every day and depend on an external service. Fixed, dated rates keep results reproducible and tests deterministic. |
| **Approval workflows, notifications** | Both need several users; there is only one persona. |

## 5. Non-functional requirements
- **Performance:** APIs respond at p95 < 300 ms on 10,000 rows. Aggregation runs in SQL with indexes, and the browser never loads the full table.
- **Money:** stored as integers in the smallest currency unit with an ISO-4217 code. No floating-point money, and no summing across currencies without conversion.
- **Integrity:** inactive employees are excluded from insights by default.
- **Quality:** business rules (validation, statistics, currency) are built test-first. Tests are fast and deterministic, and commits are small and incremental.

## 6. Assumptions (to be confirmed with Incubyte)
Every employee has one fixed annual base salary. Each country has a single currency. One HR Manager uses the app at a time. No hard deadline has been given, so the aim is to submit as soon as possible.
