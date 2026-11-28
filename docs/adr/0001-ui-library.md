# ADR 0001: UI library: Mantine + TanStack Table

**Status:** Accepted · **Date:** 2026-11-28

## Context
The frontend is a React + TypeScript single-page app for one HR Manager (see [`docs/design/`](../design/)). The screens need:

- a **data table** with server-side pagination, sorting and filtering over 10,000 rows
- **forms** with field-level validation and server errors mapped onto fields
- **select inputs** for country, department, job title and status, plus a date picker for hire date
- **dialogs** (deactivate, reactivate, discard changes) and **toasts**
- **stat cards**, **skeleton loaders** and a simple **bar chart**
- a theme that can take our [design tokens](../design/design-tokens.md) in one place

The goal is to spend time on product logic and tests, not on assembling and styling basic components.

## Options considered

| Criteria | **Mantine** | MUI | shadcn/ui + Tailwind | Ant Design |
|----------|-------------|-----|----------------------|------------|
| Forms with validation | Built in (`@mantine/form` + Zod resolver) | Bring your own (React Hook Form) | Bring your own | Built in |
| Dialogs + toasts | Built in (`modals`, `notifications`) | Dialog built in; toasts need a package | Copy-in components | Built in |
| Bar chart | Built in (`@mantine/charts`) | Separate package | Separate library | Separate library |
| Data table, server-side | TanStack Table (headless) on Mantine's `Table` | DataGrid (some features paid) | TanStack Table | Built in `Table` |
| Theming from tokens | One theme object | Theme object | Tailwind config | Theme tokens |
| Bundle and styling weight | Moderate | Heavier | Light (you own the code) | Heaviest |
| Glue code we'd write | **Least** | Medium | Most | Low, but opinionated look |

## Decision
Use **Mantine** for components, forms, dialogs, toasts, charts and theming, and **TanStack Table** (headless) for table state: sorting, pagination and column definitions, rendered with Mantine's `Table`.

Packages: `@mantine/core`, `@mantine/hooks`, `@mantine/form`, `@mantine/notifications`, `@mantine/modals`, `@mantine/charts`, `@mantine/dates`, `mantine-form-zod-resolver`, `@tanstack/react-table`.

## Why
- **Fewest moving parts:** forms, dialogs, toasts and the chart come from one library with one styling approach.
- **Server-side tables stay explicit:** TanStack Table runs in "manual" mode, so the URL and API own paging and sorting. That matches the "never load all 10,000 rows" rule, with no paid grid features needed.
- **Tokens map in one place:** colours, font, radius and spacing go into a single `createTheme` call.
- **Validation is shared with the API:** Mantine form accepts Zod schemas (through `mantine-form-zod-resolver`), so the same rules can run in the browser and on the server.

## Consequences
- The table needs a small wrapper (`DataTable`) that connects TanStack Table to Mantine's markup, sort headers and pagination. It's written once and reused.
- `@mantine/charts` is built on Recharts, which is enough for one bar chart. A richer chart library would be a later decision.
- We follow Mantine's styling approach (CSS modules and theme props), not Tailwind.
- If the UI ever needed a very different look, swapping the library would mostly touch our wrapper components, because pages use our own component layer for anything beyond plain layout primitives (see the [component inventory](../design/components.md)).
