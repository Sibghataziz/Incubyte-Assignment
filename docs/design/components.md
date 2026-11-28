# Component Inventory

The app's own component layer, built on Mantine ([ADR 0001](../adr/0001-ui-library.md)). **Pages use these components for anything with behaviour or formatting**, and touch Mantine only for plain layout primitives (`Group`, `Stack`, `Button`, `Text`). Styling, states and formatting live in one place, so the library stays swappable.

Each component is defined once below. Everything else, including the screen sections at the end, links back to that definition instead of repeating it. Loading, empty and error behaviour follows [`ui-states.md`](ui-states.md).

## Screens

| Key | Screen | Route | Wireframe |
|-----|--------|-------|-----------|
| D | [Dashboard](#screen-dashboard) | `/` | [wireframe](wireframes.md) |
| E | [Employees](#screen-employees) | `/employees` | [wireframe](wireframes.md) |
| F | [Employee form](#screen-employee-form) | `/employees/new`, `/employees/:id/edit` | [wireframe](wireframes.md) |
| C | [Country insights](#screen-country-insights) | `/insights/:countryCode` | [wireframe](wireframes.md) |

## Layout

### AppLayout
- **Does:** Top nav (Dashboard, Employees, Insights) and the page container; highlights the active tab. The Insights tab links to `/insights`, which opens India (`/insights/IN`).
- **Built on:** `AppShell`
- **Props:** `children`
- **Used in:** [Dashboard](#screen-dashboard), [Employees](#screen-employees), [Employee form](#screen-employee-form), [Country insights](#screen-country-insights) *(shared)*

### PageHeader
- **Does:** Breadcrumb, page title, subtitle and actions on the right (e.g. **Add employee**).
- **Built on:** `Group`, `Title`, `Breadcrumbs`
- **Props:** `title, subtitle?, breadcrumbs?, actions?`
- **Used in:** [Dashboard](#screen-dashboard), [Employees](#screen-employees), [Employee form](#screen-employee-form), [Country insights](#screen-country-insights) *(shared)*

## Data display

### DataTable
- **Does:** Server-side table: sortable headers, pagination, loading skeleton, empty and error states. Keeps the old rows faded while the next page loads. Rows can be clickable. Server-side sorting and paging by default; pagination can be turned off and sorting done in the browser for small grouped results (used that way by `InsightTable`).
- **Built on:** TanStack Table (manual mode) + `Table`
- **Props:** `columns, rows, total, sort, onSortChange, page?, pageSize?, onPageChange?, status, onRowClick?, mode: 'server' | 'client'`
- **Uses:** [`SortHeader`](#sortheader), [`Pagination`](#pagination), [`EmptyState`](#emptystate), [`ErrorBanner`](#errorbanner)
- **Used by:** [`InsightTable`](#insighttable)
- **Used in:** [Employees](#screen-employees)

### SortHeader
- **Does:** Column header with a sort arrow. Can be disabled with a hint, e.g. salary without a country filter.
- **Built on:** `UnstyledButton`, `Tooltip`
- **Props:** `label, direction?, disabledHint?`
- **Used by:** [`DataTable`](#datatable)
- **Used in:** [Employees](#screen-employees), [Country insights](#screen-country-insights) *(shared)*

### Pagination
- **Does:** "Showing 1–20 of 9,812", page size (20 / 50 / 100) and page buttons.
- **Built on:** `Pagination`, `Select`
- **Props:** `page, pageSize, total, onChange`
- **Used by:** [`DataTable`](#datatable)
- **Used in:** [Employees](#screen-employees)

### StatCard
- **Does:** Label, large number and optional note; skeleton while loading.
- **Built on:** `Paper`, `Text`
- **Props:** `label, value, note?, loading?`
- **Uses:** [`Money`](#money)
- **Used in:** [Dashboard](#screen-dashboard), [Country insights](#screen-country-insights) *(shared)*

### InsightTable
- **Does:** Stats per group (e.g. per country, department or job title) with only the columns a screen needs; sorted on the client; tags small groups; rows can link elsewhere (dashboard country rows open that country's insights).
- **Built on:** `DataTable`
- **Props:** `groupLabel, columns, rows, currency, onRowClick?`
- **Uses:** [`DataTable`](#datatable), [`Money`](#money), [`SmallSampleTag`](#smallsampletag)
- **Used in:** [Dashboard](#screen-dashboard), [Country insights](#screen-country-insights) *(shared)*

### PayBarChart
- **Does:** Median salary per country in USD, with the indicative label; own skeleton and error state.
- **Built on:** `@mantine/charts` `BarChart`
- **Props:** `data, ratesAsOf, status`
- **Uses:** [`IndicativeLabel`](#indicativelabel)
- **Used in:** [Dashboard](#screen-dashboard)

### Money
- **Does:** Formats an amount in its currency's own grouping (₹18,50,000; $142,000), or compact ($118k); tabular digits so columns line up.
- **Built on:** `formatMoney`
- **Props:** `amountMinor, currency, compact?`
- **Used by:** [`StatCard`](#statcard), [`InsightTable`](#insighttable)
- **Used in:** [Dashboard](#screen-dashboard), [Employees](#screen-employees), [Country insights](#screen-country-insights) *(shared)*

### StatusBadge
- **Does:** Active / Inactive, always with text, not colour alone.
- **Built on:** `Badge`
- **Props:** `status`
- **Used in:** [Employees](#screen-employees)

### RowActions
- **Does:** Per-row links: **Edit** and **Deactivate** for active employees, **Edit** and **Reactivate** for inactive ones; deactivate/reactivate open a confirm dialog.
- **Built on:** `Group`, `Anchor`
- **Props:** `employee, onEdit, onDeactivate, onReactivate`
- **Uses:** [`ConfirmDialog`](#confirmdialog)
- **Used in:** [Employees](#screen-employees)

### IndicativeLabel
- **Does:** "Indicative · rates as of 01 Nov 2026" next to any converted USD figure.
- **Built on:** `Text`
- **Props:** `asOf`
- **Used by:** [`PayBarChart`](#paybarchart)
- **Used in:** [Dashboard](#screen-dashboard)

### SmallSampleTag
- **Does:** Flags groups with fewer than 3 people.
- **Built on:** `Badge`
- **Used by:** [`InsightTable`](#insighttable)
- **Used in:** [Country insights](#screen-country-insights)

## Filters and navigation

### SearchInput
- **Does:** Name or email search, debounced ~300 ms.
- **Built on:** `TextInput`, `useDebouncedValue`
- **Props:** `value, onChange`
- **Used by:** [`FilterBar`](#filterbar)
- **Used in:** [Employees](#screen-employees)

### FilterSelect
- **Does:** One filter dropdown with an "All" option.
- **Built on:** `Select`
- **Props:** `label, options, value, onChange`
- **Used by:** [`FilterBar`](#filterbar)
- **Used in:** [Employees](#screen-employees)

### FilterBar
- **Does:** Search, filters and **Clear filters**; reads and writes the URL. Status defaults to **Active**.
- **Built on:** `SearchInput`, `FilterSelect`
- **Props:** `filters, onChange, onClear`
- **Uses:** [`SearchInput`](#searchinput), [`FilterSelect`](#filterselect), [`useUrlState`](#useurlstate)
- **Used in:** [Employees](#screen-employees)

### CountrySwitcher
- **Does:** Moves between countries and updates the URL (`/insights/IN` → `/insights/DE`).
- **Built on:** `Select`
- **Props:** `value, countries`
- **Used in:** [Country insights](#screen-country-insights)

### BreakdownToggle
- **Does:** Switches the breakdown between job title and department.
- **Built on:** `SegmentedControl`
- **Props:** `value, onChange`
- **Used in:** [Country insights](#screen-country-insights)

## Forms

### EmployeeForm
- **Does:** Shared add/edit form. Zod validation in the browser; server errors shown on the matching field; Save disabled with a spinner while saving; skeleton fields while an employee loads for editing; read-only currency shown next to the country.
- **Built on:** `@mantine/form` + Zod resolver
- **Props:** `initialValues?, loading?, onSubmit, serverErrors?`
- **Uses:** [`CountrySelect`](#countryselect), [`ReferenceSelect`](#referenceselect), [`MoneyInput`](#moneyinput), [`DateField`](#datefield), [`UnsavedChangesGuard`](#unsavedchangesguard)
- **Used in:** [Employee form](#screen-employee-form)

### CountrySelect
- **Does:** Picks a country and sets the read-only currency.
- **Built on:** `Select`
- **Props:** `value, onChange`
- **Used by:** [`EmployeeForm`](#employeeform)
- **Used in:** [Employee form](#screen-employee-form)

### ReferenceSelect
- **Does:** Picks a job title or department from the fixed lists.
- **Built on:** `Select` (searchable)
- **Props:** `kind, value, onChange`
- **Used by:** [`EmployeeForm`](#employeeform)
- **Used in:** [Employee form](#screen-employee-form)

### MoneyInput
- **Does:** Whole-number salary with the currency symbol and grouping.
- **Built on:** `NumberInput`
- **Props:** `currency, value, onChange`
- **Used by:** [`EmployeeForm`](#employeeform)
- **Used in:** [Employee form](#screen-employee-form)

### DateField
- **Does:** Hire date picker.
- **Built on:** `@mantine/dates` `DateInput`
- **Props:** `value, onChange`
- **Used by:** [`EmployeeForm`](#employeeform)
- **Used in:** [Employee form](#screen-employee-form)

## Feedback

### ConfirmDialog
- **Does:** Deactivate, reactivate and discard prompts; red button when destructive.
- **Built on:** `@mantine/modals`
- **Props:** `title, message, confirmLabel, danger?`
- **Used by:** [`RowActions`](#rowactions), [`UnsavedChangesGuard`](#unsavedchangesguard)
- **Used in:** [Employees](#screen-employees), [Employee form](#screen-employee-form) *(shared)*

### UnsavedChangesGuard
- **Does:** Asks "Discard changes?" on Cancel, nav clicks or browser back.
- **Built on:** `ConfirmDialog` + router blocker
- **Props:** `when`
- **Uses:** [`ConfirmDialog`](#confirmdialog)
- **Used by:** [`EmployeeForm`](#employeeform)
- **Used in:** [Employee form](#screen-employee-form)

### ErrorBanner
- **Does:** Red banner for a failed section with **Retry**; the rest of the page keeps working.
- **Built on:** `Alert`
- **Props:** `message, onRetry`
- **Used by:** [`DataTable`](#datatable)
- **Used in:** [Dashboard](#screen-dashboard), [Employees](#screen-employees), [Country insights](#screen-country-insights) *(shared)*

### EmptyState
- **Does:** Message plus the next step, e.g. "No employees match these filters" + **Clear filters**.
- **Built on:** `Stack`
- **Props:** `title, message, action?`
- **Used by:** [`DataTable`](#datatable), [`NotFound`](#notfound)
- **Used in:** [Dashboard](#screen-dashboard), [Employees](#screen-employees), [Country insights](#screen-country-insights) *(shared)*

### NotFound
- **Does:** Unknown employee or country, with a way back.
- **Built on:** `EmptyState`
- **Props:** `title, backTo, backLabel`
- **Uses:** [`EmptyState`](#emptystate)
- **Used in:** [Employee form](#screen-employee-form), [Country insights](#screen-country-insights) *(shared)*

### notify
- **Does:** Success and failure toasts, top-right, hide after 4 s.
- **Built on:** `@mantine/notifications`
- **Props:** `notify.success(msg), notify.error(msg)`
- **Used in:** [Employees](#screen-employees), [Employee form](#screen-employee-form) *(shared)*

## Shared helpers

### useUrlState
- **Does:** Reads and writes search, filters, sort and page in the URL, and remembers the list URL so saving or cancelling a form returns to the same filtered page.
- **Built on:** React Router search params
- **Used by:** [`FilterBar`](#filterbar)
- **Used in:** [Employees](#screen-employees), [Employee form](#screen-employee-form), [Country insights](#screen-country-insights) *(shared)*

### formatters
- **Does:** `formatMoney`, `formatCompact`, `formatDate`, `formatCount`: the rules in [design tokens](design-tokens.md), unit-tested.
- **Built on:** `Intl.NumberFormat`, `Intl.DateTimeFormat`
- **Used in:** [Dashboard](#screen-dashboard), [Employees](#screen-employees), [Employee form](#screen-employee-form), [Country insights](#screen-country-insights) *(shared)*

### theme
- **Does:** Design tokens mapped onto one Mantine `createTheme`.
- **Built on:** `createTheme`
- **Used in:** [Dashboard](#screen-dashboard), [Employees](#screen-employees), [Employee form](#screen-employee-form), [Country insights](#screen-country-insights) *(shared)*

## Usage by screen

Each screen lists the components it uses as references to their definitions above.

### Screen: Dashboard
Route `/`

- **Only here:** [`PayBarChart`](#paybarchart), [`IndicativeLabel`](#indicativelabel)
- **Shared:** [`AppLayout`](#applayout), [`PageHeader`](#pageheader), [`StatCard`](#statcard), [`InsightTable`](#insighttable), [`Money`](#money), [`ErrorBanner`](#errorbanner), [`EmptyState`](#emptystate), [`formatters`](#formatters), [`theme`](#theme)

### Screen: Employees
Route `/employees`

- **Only here:** [`DataTable`](#datatable), [`Pagination`](#pagination), [`StatusBadge`](#statusbadge), [`RowActions`](#rowactions), [`SearchInput`](#searchinput), [`FilterSelect`](#filterselect), [`FilterBar`](#filterbar)
- **Shared:** [`AppLayout`](#applayout), [`PageHeader`](#pageheader), [`SortHeader`](#sortheader), [`Money`](#money), [`ConfirmDialog`](#confirmdialog), [`ErrorBanner`](#errorbanner), [`EmptyState`](#emptystate), [`notify`](#notify), [`useUrlState`](#useurlstate), [`formatters`](#formatters), [`theme`](#theme)

### Screen: Employee form
Route `/employees/new`, `/employees/:id/edit`

- **Only here:** [`EmployeeForm`](#employeeform), [`CountrySelect`](#countryselect), [`ReferenceSelect`](#referenceselect), [`MoneyInput`](#moneyinput), [`DateField`](#datefield), [`UnsavedChangesGuard`](#unsavedchangesguard)
- **Shared:** [`AppLayout`](#applayout), [`PageHeader`](#pageheader), [`ConfirmDialog`](#confirmdialog), [`NotFound`](#notfound), [`notify`](#notify), [`useUrlState`](#useurlstate), [`formatters`](#formatters), [`theme`](#theme)

### Screen: Country insights
Route `/insights/:countryCode`

- **Only here:** [`SmallSampleTag`](#smallsampletag), [`CountrySwitcher`](#countryswitcher), [`BreakdownToggle`](#breakdowntoggle)
- **Shared:** [`AppLayout`](#applayout), [`PageHeader`](#pageheader), [`SortHeader`](#sortheader), [`StatCard`](#statcard), [`InsightTable`](#insighttable), [`Money`](#money), [`ErrorBanner`](#errorbanner), [`EmptyState`](#emptystate), [`NotFound`](#notfound), [`useUrlState`](#useurlstate), [`formatters`](#formatters), [`theme`](#theme)
