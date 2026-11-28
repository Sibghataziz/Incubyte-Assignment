# Prompts – 02 UI design

Branch: `docs/ui-design` · Output: [`docs/design/`](../../design/)
Selected prompts, lightly tidied for spelling.

### 1. Plan the steps
**Prompt:** "I was thinking to first confirm the architecture: design, UI library and components, DB models, API contract and so on. We will create a branch for each step and have multiple commits inside each step. Give me the detailed plan."
**AI output:** a step-by-step plan (design docs first, then build), with branch names, commit messages per step and merge rules.
**My decision:** adopted the plan; added the rule that I stage and commit every change myself after reviewing it.

### 2. User flows
**Prompt:** "okay start with the plan"
**AI output:** `user-flows.md` with the screens, routes, a navigation map and six flows as Mermaid diagrams.

### 3. Wireframes
**Prompt:** "can we add images of what we are expecting?"
**AI output:** SVG wireframes for the Dashboard, Employees list, Employee form and Country insights, with yellow notes for behaviour.
**Follow-up prompt:** "will these be present inside the main UI too?"
**AI output:** explained the notes are annotations only, and offered to move them into the markdown.
**My decision:** keep the notes on the images.

### 4. Navigation to country insights
**Prompts:** "how the user will navigate from dashboard to country insight?" → "No, keep the notes, no need to make the bars clickable. If you add the insight tab, how will the country be selected?" → "make IN default"
**AI output:** described the existing path (country rows on the dashboard), proposed clickable chart bars and an Insights tab with three ways to pick a country.
**My decision:** rejected clickable bars; added an **Insights** tab that opens **India** by default, with a country switcher on the page.

### 5. Final review before locking the flows
**Prompt:** "please check the flow once again, as we finalise this we can not change this later"
**AI output:** found gaps and asked four questions: how salary sorting works with mixed currencies, whether the list shows active or all employees by default, whether to allow reactivation, and whether job title/department are free text or fixed lists. Also fixed smaller gaps (unsaved-changes prompt, not-found pages, navigation map, Flow 6 wording).
**My decision:** salary sorting only within one country; active employees by default; add Reactivate; fixed lists for job title and department.

### 6. States and tokens
**Prompt:** "done" (after each commit, to continue with the plan)
**AI output:** `ui-states.md` with a states sheet (loading, empty, error, not found, confirm dialogs, unsaved changes, toasts) and `design-tokens.md` (colour, type, spacing, layout, number/money/date formatting).
**My decision:** reviewed and committed both as separate commits.
