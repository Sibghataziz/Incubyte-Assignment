# UI States

Every screen in [`wireframes.md`](wireframes.md) shows its normal, "happy path" view. This document covers everything else: what the HR Manager sees while data loads, when there's nothing to show, when something fails, and when an action needs confirming.

![UI states wireframe](wireframes/ui-states.svg)

## Shared patterns

| # | State | When it appears | What the user sees |
|---|-------|-----------------|--------------------|
| 1 | **Loading** | Any request in flight | Grey skeleton blocks in the shape of the real content (cards, table rows). No full-page spinner, so the layout doesn't jump when data arrives. |
| 2 | **Empty** | A request succeeds but returns nothing | A short message saying why, plus the next step, e.g. "No employees match these filters" with **Clear filters**. |
| 3 | **Error** | A request fails (network or server) | A red banner in place of the failed section, with **Retry**. Other sections of the page keep working. |
| 4 | **Not found** | The URL points at something that doesn't exist | A full-page message with a way back, e.g. "Employee not found" with **Back to Employees**. |
| 5 | **Confirm deactivate** | Deactivate on a row | Dialog naming the person; red **Deactivate** button; Cancel does nothing. |
| 6 | **Confirm reactivate** | Reactivate on an inactive row | Dialog naming the person; **Reactivate** button. |
| 7 | **Unsaved changes** | Cancel, or leaving the form, with edits not saved | "Discard changes?" with **Keep editing** and red **Discard**. |
| 8 | **Toasts** | After a save, deactivate or reactivate | Short message, top-right, hides after 4 seconds. Green for success, red for failure. |

## Per screen

### Dashboard
- **Loading:** skeleton for the stat cards, both tables and the chart.
- **Error:** each section (cards, pay by country, USD chart, pay by department) fails on its own with its own Retry, so one failed query doesn't blank the page.
- **Empty:** only if there are no active employees at all: "No active employees yet". Not expected with seeded data, but handled.

### Employees
- **Loading:** skeleton table rows. When changing page, search or filters, the current rows stay visible but faded until the new page arrives, so the table doesn't flicker.
- **Empty:** "No employees match these filters" + **Clear filters**.
- **Error:** banner above the table with Retry; the filter bar stays usable.
- **Confirmations:** Deactivate (state 5) and Reactivate (state 6). After confirming, a toast appears and the list refreshes. With the default Active filter, a deactivated person drops out of the current page.
- **Salary sort hint:** with no country filter, hovering the salary column shows "Filter by a country to sort by salary".

### Employee form (add and edit)
- **Loading (edit only):** skeleton fields while the employee loads.
- **Not found (edit only):** `/employees/:id/edit` for an unknown ID shows "Employee not found" + **Back to Employees**.
- **Validation errors:** shown under the field, in red, as the user types and after the server replies. No toast for field errors.
- **Saving:** Save button shows a spinner and is disabled, preventing double submits.
- **Save failed (network/server):** red toast "Couldn't save. Please try again."; the form keeps everything the user typed.
- **Saved:** green toast "Employee saved", then back to Employees.
- **Unsaved changes:** state 7 on Cancel, on clicking a nav tab, or on a browser back with edits pending.

### Country insights
- **Loading:** skeleton stat cards and table.
- **Empty:** a valid country with no active employees: "No active employees in Germany". The page stays, so the user can switch country.
- **Not found:** `/insights/XX` for an unknown country code shows "Country not found" + **Back to Insights** (which opens India).
- **Error:** banner with Retry; the country switcher stays usable.
- **Small groups:** a job title or department with fewer than 3 people is shown with a "small sample" tag, because averages from 1–2 people are misleading.

## Wording rules
- Say what happened and what to do next, in plain words. No error codes or stack traces.
- Name the person in confirmations ("Deactivate Aarav Sharma?"), never "Are you sure?".
- Red is only for destructive actions and failures; everything else uses the primary colour.
