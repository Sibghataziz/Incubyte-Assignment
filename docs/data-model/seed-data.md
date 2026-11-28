# Seed Data

The seed script loads the reference data and **exactly 10,000 synthetic employees**. It produces **identical data on every run**, so demos, tests and performance measurements are repeatable.

## Countries, currencies and rates

| Country | Code | Currency | Headcount | Rate to USD (fixed, as of 2026-11-01) |
|---------|------|----------|-----------|---------------------------------------|
| India | IN | INR | 4,000 | 0.01200000 |
| United States | US | USD | 2,500 | 1.00000000 |
| United Kingdom | GB | GBP | 1,300 | 1.27000000 |
| Germany | DE | EUR | 1,200 | 1.08000000 |
| United Arab Emirates | AE | AED | 1,000 | 0.27229408 |

Rates are fixed reference values for an indicative comparison, not live market rates. The AED rate follows the fixed peg of 3.6725 AED per USD.

## Departments and job titles

Each job title belongs to exactly one department and has a **level** (L1–L4) that sets its salary range.

| Department | Job titles (level) |
|------------|--------------------|
| Engineering | Software Engineer (L2), QA Engineer (L2), Senior Software Engineer (L3), Staff Engineer (L4), Engineering Manager (L4) |
| Product | Product Designer (L2), Product Manager (L3), Senior Product Manager (L4) |
| Data | Data Analyst (L2), Data Scientist (L3) |
| Sales | Sales Executive (L1), Account Manager (L2), Sales Manager (L3) |
| Operations | Operations Associate (L1), Operations Manager (L3) |
| People | HR Specialist (L2), Recruiter (L2), HR Manager (L3) |
| Finance | Accountant (L2), Finance Manager (L3) |

7 departments and 20 job titles. Junior and mid-level titles are drawn more often than managers, so headcounts look realistic (many Software Engineers, few Engineering Managers). That also means some country and title combinations have fewer than 3 people, which exercises the "small sample" tag.

## Salary ranges (annual base, local currency)

| Level | India (INR) | US (USD) | UK (GBP) | Germany (EUR) | UAE (AED) |
|-------|-------------|----------|----------|---------------|-----------|
| L1 | ₹4,00,000 – ₹8,00,000 | $55,000 – $80,000 | £28,000 – £40,000 | €38,000 – €50,000 | 90,000 – 150,000 |
| L2 | ₹8,00,000 – ₹18,00,000 | $80,000 – $130,000 | £40,000 – £65,000 | €50,000 – €72,000 | 150,000 – 260,000 |
| L3 | ₹18,00,000 – ₹35,00,000 | $120,000 – $180,000 | £60,000 – £90,000 | €68,000 – €95,000 | 250,000 – 400,000 |
| L4 | ₹35,00,000 – ₹70,00,000 | $170,000 – $260,000 | £85,000 – £130,000 | €90,000 – €135,000 | 380,000 – 600,000 |

Each salary is drawn within its range and rounded to the nearest 1,000 local units, then stored in minor units (× 100).

## Employee fields

| Field | How it's generated |
|-------|--------------------|
| `id` | UUID built from the seeded random generator, so IDs are the same on every run |
| `full_name` | First and last names from name lists that fit the country |
| `email` | `first.last@acme.com` in lower case; a number is appended if it's already taken (`first.last2@acme.com`) |
| `job_title_id` | Weighted pick (more junior than senior) |
| `country_code`, `currency_code` | By the headcount split above; currency always the country's |
| `salary_minor` | From the level range for that country, as above |
| `hired_on` | Between 2015-01-01 and 2026-10-31 |
| `status` | About 2% `inactive` (around 200 people), the rest `active` |
| `deactivated_at` | For inactive employees only: a date after `hired_on` and before the reference date |

## Determinism
- One random generator with a **fixed seed** drives every choice, including names and UUIDs.
- All dates are calculated from a **fixed reference date (2026-11-01)**, never from "today", so a run next month gives the same data.
- Running the script twice gives byte-for-byte the same rows.

## Running it
- Reference data is inserted with `ON CONFLICT DO NOTHING` on natural keys (currency code, country code, department and title names).
- Employees are inserted in **batches of 1,000** inside one transaction, with `ON CONFLICT (id) DO NOTHING`. Because IDs are deterministic, **running it twice changes nothing**.
- A `--reset` flag empties the employees table first, for a clean reload.
- Target: the full seed finishes in a few seconds.

## Checks (automated tests)
- Exactly 10,000 employees, and the headcount per country matches the split.
- Every employee's currency matches their country's currency.
- Every salary falls inside its level range for that country.
- Two runs produce identical data (same rows, compared by hash).
- Every email is unique, ignoring case.
