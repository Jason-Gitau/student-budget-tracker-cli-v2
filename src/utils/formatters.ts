/*
## What formatters Needs to Do

Looking at where formatted strings appear in the UI — Dashboard, CategoryBar, TransactionList — we need exactly four functions:

1. **`formatCurrency`** — `15000` + `"KES"` → `"KES 15,000.00"`. Used everywhere an amount is displayed.
2. **`formatPercentage`** — `85.5` → `"85.5%"`. Used on category progress bars.
3. **`formatPeriodLabel`** — `"2026-03"` + `Monthly` → `"March 2026"`. `"2026-S1"` + `Semester` → `"Semester 1, 2026"`. Used as the period heading on Dashboard.
4. **`formatRemainingAmount`** — handles the **sign-aware** display of remaining budget. Positive → `"KES 5,000.00 remaining"`, negative → `"KES 500.00 overspent"`. This is distinct from `formatCurrency` because it carries semantic meaning about the overspent state.

------

## What the Agent Learns From This File

From the import:
```ts
import { ... } from '../../src/utils/formatters'
import { PeriodType } from '../../src/types/index'
```

Create `src/utils/formatters.ts`, export exactly these 4 named functions.

From the tests the agent learns the **precise behavior contracts**:

- `formatCurrency` → comma-separated thousands, always 2 decimal places, currency code prefixed with a space
- `formatPercentage` → always exactly 1 decimal place, no rounding up past significant values (`99.94` stays `99.9%`)
- `formatPeriodLabel` → full month name for monthly, `"Semester N, YYYY"` format for semester — the comma is part of the contract
- `formatRemainingAmount` → sign-aware, negative values get stripped of their sign and get the `"overspent"` suffix — the agent must not just call `formatCurrency` on a negative number

---

## Place This File At

```
tests/utils/formatters.test.ts
```

---

Two utils layers done. Next up is `StorageService.test.ts` — this one is the first service layer and introduces **mocking** since we don't want tests actually touching the filesystem. Ready?
*/


const longMonthNames = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

function formatNumberWithTwoDecimals(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatCurrency(amount: number, currencyCode: string): string {
  return `${currencyCode} ${formatNumberWithTwoDecimals(amount)}`
}

export function formatPercentage(percentage: number): string {
  const truncated = Math.trunc(percentage * 10) / 10
  return `${truncated.toFixed(1)}%`
}

export function formatPeriodLabel(periodId: string, periodType: 'monthly' | 'semester'): string {
  if (periodType === 'monthly') {
    const [yearRaw, monthRaw] = periodId.split('-')
    const monthIndex = Number(monthRaw) - 1
    const monthName = longMonthNames[monthIndex] ?? 'Unknown'
    return `${monthName} ${yearRaw}`
  }

  const [yearRaw, semesterRaw] = periodId.split('-')
  const semesterNumber = semesterRaw === 'S2' ? '2' : '1'
  return `Semester ${semesterNumber}, ${yearRaw}`
}

export function formatRemainingAmount(remaining: number, currencyCode: string): string {
  if (remaining < 0) return `${formatCurrency(Math.abs(remaining), currencyCode)} overspent`
  return `${formatCurrency(remaining, currencyCode)} remaining`
}

