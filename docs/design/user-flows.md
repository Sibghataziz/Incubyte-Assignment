# User Flows

How the HR Manager moves through the app to do each job in [`REQUIREMENTS.md`](../../REQUIREMENTS.md).
Each flow names the screens it touches.

## Screens

| Screen | Route | Purpose | Requirement |
|--------|-------|---------|-------------|
| Dashboard | `/` | Overview: key totals, pay by country and department, org overview in USD | F4, F5 |
| Employees | `/employees` | Find employees: search, filter, sort, paginate; deactivate or reactivate | F1, F2 |
| Employee form | `/employees/new`, `/employees/:id/edit` | Add or edit an employee | F2 |
| Country insights | `/insights/:countryCode` (`/insights` opens `/insights/IN`) | Pay in one country, broken down by job title or department | F3 |

## Navigation map

The top nav (**Dashboard**, **Employees**, **Insights**) is on every screen. The map below shows the links *inside* screens.

```mermaid
flowchart LR
    D[Dashboard] -->|click a country row| C[Country insights]
    I["Insights tab: /insights"] -->|opens India by default| C
    C -->|Switch country dropdown| C
    E[Employees] -->|Add employee| N[Employee form: new]
    E -->|Edit on a row| F[Employee form: edit]
    N -->|save or cancel| E
    F -->|save or cancel| E
```

## Flow 1: Find an employee

**Goal:** locate one person in 10,000 within a few seconds.

```mermaid
flowchart TD
    A[Open Employees: active employees shown by default] --> B[Type in search: name or email]
    B --> C{Too many results?}
    C -->|yes| D[Add filters: country, department, job title, status]
    D --> E[Sort by a column if needed]
    C -->|no| F[Scan the current page]
    E --> F
    F --> G{Found?}
    G -->|no| H[Next page or refine search]
    H --> F
    G -->|yes| I[Edit, deactivate or reactivate from the row]
```

- The **Status** filter defaults to **Active**. Choosing **Inactive** or **All** shows leavers.
- Search, filters, sort and page are kept in the URL, so a filtered view can be bookmarked or shared and the browser back button works.
- Search waits briefly after typing stops (debounced) so each keystroke doesn't trigger a request.
- Paging, filtering and sorting happen on the server; the browser never loads all 10,000 rows.
- **Salary can only be sorted when one country is filtered.** Rows in different currencies can't be ranked against each other (₹18,50,000 is not more than $142,000), so without a country filter the salary column shows a hint instead of sorting.

## Flow 2: Add an employee

**Goal:** record a new hire with a valid salary.

```mermaid
flowchart TD
    A[Employees: click Add employee] --> B[Fill in the form]
    B --> C[Pick job title and department from lists]
    C --> D[Pick a country: currency is set automatically]
    D --> E[Enter annual base salary]
    E --> F[Save]
    F --> G{Valid?}
    G -->|no: field errors| B
    G -->|yes| H[Success message: Employee saved]
    H --> I[Back to Employees]
```

- Fields: full name, email, job title, department, country, annual base salary, hire date.
- **Job title and department are picked from fixed lists**, so insights group cleanly (no "Sr. Engineer" next to "Senior Engineer"). Adding a new value to a list is a data change, not something done from the form.
- **Currency is never typed**; it comes from the country.
- Validation runs in the browser as the user types and again on the server. If the server rejects the data (e.g. the email is already used), its message appears on the matching field.
- **Cancel**, or leaving the page with unsaved changes, asks "Discard changes?" before throwing the input away.

## Flow 3: Edit an employee

**Goal:** correct details or change a salary.

```mermaid
flowchart TD
    A[Employees: Edit on a row] --> B[Form opens, pre-filled]
    B --> C[Change fields, e.g. salary or job title]
    C --> D[Save]
    D --> E{Valid?}
    E -->|no| C
    E -->|yes| F[Success message: Employee saved]
    F --> G[Back to Employees, same filters and page as before]
```

- Returning to the same filtered page means HR doesn't lose their place.
- Same form, rules and "Discard changes?" prompt as adding.
- The edit replaces the current salary; salary history is out of scope for v1.

## Flow 4: Deactivate or reactivate an employee

**Goal:** mark a leaver without losing their record, and undo it if it was a mistake.

```mermaid
flowchart TD
    A[Employees: Deactivate on an active row] --> B[Confirm dialog shows the person's name]
    B --> C{Confirm?}
    C -->|cancel| D[Nothing changes]
    C -->|confirm| E[Status becomes Inactive]
    E --> F[Success message; excluded from all insights]

    R[Employees, Status = Inactive: Reactivate on a row] --> S[Confirm dialog shows the person's name]
    S --> T{Confirm?}
    T -->|cancel| D
    T -->|confirm| U[Status becomes Active]
    U --> V[Success message; counted in insights again]
```

- Nothing is ever hard-deleted.
- Because the list shows active employees by default, a deactivated person disappears from the default view; they are found again with the **Status** filter.
- Reactivate exists so a mistaken deactivation is never a dead end.

## Flow 5: See what we pay in a country

**Goal:** answer "what do we pay in India, and for which roles?"

```mermaid
flowchart TD
    A[Dashboard: click a country row] --> C[Country insights: headcount, min, max, average, median in local currency]
    B[Insights tab: opens India by default] --> C
    C --> S{Different country?}
    S -->|yes| W[Switch country dropdown]
    W --> C
    S -->|no| D[Choose a breakdown: Job title or Department]
    D --> E[Table of the same stats per job title or department]
    E --> F[Sort the table, e.g. by median]
```

- Two ways in: a country row on the dashboard, or the **Insights** tab, which opens India (`/insights/IN`) by default.
- The **Switch country** dropdown moves between countries without going back, and updates the URL.
- Figures are shown in the country's own currency, so nothing needs converting, and sorting by pay is always valid here.
- Only active employees are counted.

## Flow 6: Compare pay across countries

**Goal:** answer "how does pay compare between countries?"

```mermaid
flowchart TD
    A[Dashboard] --> B[Org overview in USD: median salary per country]
    A --> C[Total pay card and pay by department, in USD]
    B --> D[Label: Indicative, rates as of DATE]
    C --> D
```

- Conversion uses a fixed rate table with a date, so the numbers are the same every time.
- The label makes clear these are indicative figures, not exact pay.
- Amounts in different currencies are only ever combined after converting to USD.

## States every screen handles

Loading, empty and error states, the deactivate and reactivate confirm dialogs, and "not found" pages (an unknown employee in `/employees/:id/edit`, an unknown country in `/insights/:countryCode`) are specified in `ui-states.md`.
