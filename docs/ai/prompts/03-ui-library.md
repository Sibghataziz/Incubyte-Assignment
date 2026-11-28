# Prompts – 03 UI library

Branch: `docs/ui-library` · Output: [`docs/adr/0001-ui-library.md`](../../adr/0001-ui-library.md)
Selected prompts; key decisions only.

### 1. Choose the UI library
**Prompt:** asked to pick the UI library from the options the AI compared.
**Outcome:** the screen needs listed (server-side table, validated forms, dialogs, toasts, selects, chart) and four options compared: Mantine + TanStack Table, MUI, shadcn/ui + Tailwind, Ant Design.
**My decision:** Mantine + TanStack Table: forms, dialogs, toasts and charts from one library, with TanStack Table in manual mode so paging and sorting stay on the server.

### 2. Component inventory
**Prompt:** "map each component with its usable place and functionality, and if it is usable at multiple places, use reference"
**Outcome:** one inventory where each component is defined once (functionality, built on, props, where used), and each screen lists its components as links back to those definitions.
**My decision:** no separate page-to-component document; one inventory with references, so shared components are never described twice.
