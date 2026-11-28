# Money Rules

How salaries are stored, sent, converted, aggregated and shown. These rules apply to the database, the API and the UI alike, and each one is covered by unit tests.

## 1. Storage
- A salary is a **whole number of minor units** (`salary_minor BIGINT`) plus its **currency code** (`currency_code CHAR(3)`). ₹18,50,000.00 is stored as `185000000` paise with `INR`.
- `currencies.minor_unit` says how many decimal places a currency has. All five seeded currencies (INR, USD, GBP, EUR, AED) use 2.
- **Local currency is the source of truth.** USD is never stored on an employee, so a rate change never requires recomputing or rewriting salaries.
- No floating-point numbers anywhere for money: `BIGINT` for amounts, `NUMERIC` for rates and arithmetic in SQL.

## 2. Over the API
- Amounts travel as **integers in minor units** with their currency: `{ "amountMinor": 185000000, "currency": "INR" }`. The largest realistic salary is far below JavaScript's safe-integer limit, so no precision is lost.
- Exchange rates travel as **decimal strings** (`"0.01200000"`), never JSON floats.
- Converted USD figures are returned as integer cents, together with the rates' `asOfDate`.
- The form works in whole currency units; the client multiplies by `10^minor_unit` before sending and the API validates the result.

## 3. Validation
- Salary must be a positive integer number of minor units.
- Upper bound: 1,000,000,000 major units (e.g. ₹100 crore or $1 billion), to catch typing mistakes such as an extra few zeros.
- The currency must be the employee's country currency. The API derives it from the country, and the database's composite foreign key rejects anything else.

## 4. Conversion to USD
- `usd = salary_minor / 10^minor_unit × usd_rate`, computed in SQL with `NUMERIC`.
- Rates come from `exchange_rates`: one fixed rate per currency with an `as_of_date`. USD has rate `1`.
- **Round once, at the end**, to whole cents for the API and whole dollars for display. Intermediate results are never rounded.
- Every converted figure is shown with **"Indicative · rates as of <date>"**.

## 5. Aggregation
- **Sums, averages, minimums, maximums, medians and percentiles are only computed within one currency, or after converting every amount to USD.** Adding ₹ to $ is never allowed.
- Country insights work in the country's own currency, so no conversion is needed.
- Cross-country figures (total pay, pay by department, median per country on the dashboard) convert each salary to USD first, then aggregate.
- Median uses `percentile_cont(0.5)`. Averages are computed as `NUMERIC` and rounded only when displayed.
- Only active employees are included unless a screen says otherwise.

## 6. Sorting
- Sorting by salary is only valid within one currency, so the Employees list allows it **only when one country is filtered**.
- The API enforces the same rule: `sort=salary` without a `country` filter returns `400` with a clear message. The UI never sends it, but the API doesn't rely on that.
- Sorting inside country insights is always valid (one currency).

## 7. Display
Formatting follows [`design-tokens.md`](../design/design-tokens.md): the currency symbol, the currency's own digit grouping (INR uses lakh/crore: ₹18,50,000), no decimals for annual salaries, compact form in charts ($118k), and tabular digits in tables. One shared, unit-tested `formatMoney` helper does this.
