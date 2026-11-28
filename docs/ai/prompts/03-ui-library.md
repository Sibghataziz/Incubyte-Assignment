# Prompts – 03 UI library

Branch: `docs/ui-library` · Output: [`docs/adr/0001-ui-library.md`](../../adr/0001-ui-library.md)
Selected prompts; key decisions only.

### 1. Choose the UI library
**Prompt:** "done, next" (moving to the UI library step of the plan)
**Outcome:** the screen needs listed (server-side table, validated forms, dialogs, toasts, selects, chart) and four options compared: Mantine + TanStack Table, MUI, shadcn/ui + Tailwind, Ant Design.
**My decision:** Mantine + TanStack Table: forms, dialogs, toasts and charts from one library, with TanStack Table in manual mode so paging and sorting stay on the server.
