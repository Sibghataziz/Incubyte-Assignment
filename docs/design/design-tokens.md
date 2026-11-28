# Design Tokens

The small set of values every screen uses, so the wireframes turn into a consistent UI. They are library-agnostic: once the UI library is chosen, these map onto its theme (one place to change them).

![Design tokens](wireframes/design-tokens.svg)

## Colour

| Token | Value | Used for |
|-------|-------|----------|
| `text` | `#1f2937` | Body text, headings, nav bar background |
| `text-muted` | `#6b7280` | Labels, helper text, table headers |
| `border` | `#d1d5db` | Inputs, cards, table lines |
| `surface-muted` | `#f3f4f6` | Table header, read-only inputs, skeletons |
| `surface` | `#ffffff` | Page and card background |
| `primary` | `#2563eb` | Primary buttons, links, active tab, focus ring |
| `primary-hover` | `#1d4ed8` | Hover/pressed state of primary |
| `primary-subtle` | `#dbeafe` | Chart bars, selected row |
| `success` / `success-bg` | `#15803d` / `#f0fdf4` | Active badge, success toasts |
| `danger` / `danger-bg` | `#dc2626` / `#fef2f2` | Destructive buttons, field errors, error banners |
| `warning` / `warning-bg` | `#b45309` / `#fffbeb` | "Indicative" FX label, "small sample" tag |

- Every text colour above meets **WCAG AA (≥ 4.5:1)** on white, and white text meets it on `primary` and `danger`.
- Status is never shown by colour alone: badges and toasts always carry a word ("Active", "Inactive") or an icon.

## Typography

Font: **Inter**, falling back to the system UI font. Money and counts use **tabular figures** (`font-variant-numeric: tabular-nums`) so digits line up in table columns.

| Token | Size / weight | Used for |
|-------|---------------|----------|
| `display` | 24px / 700 | Page titles |
| `title` | 18px / 700 | Section titles, dialog titles |
| `body` | 14px / 400 | Table cells, form inputs, body text |
| `small` | 12px / 400–600 | Labels, helper text, "as of" notes |
| `number` | 24px / 700 | Stat card values |

## Spacing, radius, elevation

- **Spacing:** 4px base — `4, 8, 12, 16, 24, 32, 48`. Cards use 16–24px padding; sections are 32px apart.
- **Radius:** 6px for inputs, buttons and cards; 10px for dialogs.
- **Elevation:** flat cards with a 1px `border`; only dialogs and toasts get a shadow.

## Layout

- Desktop-first, **min width 1280px** design target, content max width 1200px, centred.
- Tables scroll horizontally below 1024px rather than squashing columns.
- One top nav bar (56px) on every screen: Dashboard, Employees, Insights.

## Formatting numbers, money and dates

| What | Rule | Example |
|------|------|---------|
| Money in a table or card | Currency symbol, the currency's own grouping, no decimals (annual salaries are whole units) | `₹18,50,000` · `$142,000` · `€68,000` |
| Grouping | Locale follows the **currency**, not the browser: INR uses Indian grouping (lakh/crore) | `₹18,50,000`, not `₹1,850,000` |
| USD figures from conversion | Always paired with the "Indicative · rates as of …" label | `$612.4M` |
| Large numbers in charts | Compact form | `$118k`, `$262.1M` |
| Counts | Thousands separator | `9,812` |
| Dates | Day, short month, year — unambiguous for every country | `01 Nov 2026` |

All formatting goes through one shared helper (built on `Intl.NumberFormat` / `Intl.DateTimeFormat`), so the rules live in one place and are unit-tested.
