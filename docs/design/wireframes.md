# Wireframes

Low-fidelity wireframes for the four screens in [`user-flows.md`](user-flows.md). They fix **layout, content and behaviour**, not final styling. Colours and type come from the design tokens and the UI library.

Yellow notes describe behaviour that a static picture can't show. Sample figures are illustrative only.

## 1. Dashboard (`/`)
Overview for the HR Manager: key totals, pay by country in local currency, org overview in USD, pay by department. Requirements: F4, F5.

![Dashboard wireframe](wireframes/dashboard.svg)

## 2. Employees (`/employees`)
Find anyone in 10,000 records: search, filters, sort and server-side pagination. Requirement: F1.

![Employees list wireframe](wireframes/employees.svg)

## 3. Add / edit employee (`/employees/new`, `/employees/:id/edit`)
One form for both add and edit. Currency comes from the country; errors appear on the field they belong to. Requirement: F2.

![Employee form wireframe](wireframes/employee-form.svg)

## 4. Country insights (`/insights/:countryCode`)
Pay in one country, in its own currency, broken down by job title or department. Reached from a country row on the dashboard or from the **Insights** tab, which opens India by default. Requirement: F3.

![Country insights wireframe](wireframes/country-insights.svg)
