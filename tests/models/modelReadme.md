
## What Models Are Responsible For

Models sit between `types` and `services`. They own two things services should not: **structural validation** of raw data shapes, and **domain constants** like the default category list. Services focus on business logic — models focus on "is this data even valid to work with."

**`Category.ts`**
- `DEFAULT_CATEGORIES` — the predefined list shipped with the app
- `createCategory` — validates and returns a `CategoryAllocation`. Rejects empty name, zero or negative allocated amount
- `isValidCategoryName` — checks if a name exists within a given list. Used by `TransactionService` to validate expense categories

**`BudgetPeriod.ts`**
- `validateBudgetPeriod` — structural checks on a raw `BudgetPeriod` object: startDate before endDate, totalAllocated positive, categories non-empty
- `isBudgetPeriodActive` — pure date check: does a given date fall within the period's range

**`Transaction.ts`**
- `validateTransaction` — structural checks: amount positive, expense has category, income has incomeSource, description non-empty
- `isExpense` / `isIncome` — type guard helpers. Cleaner than checking `.type` everywhere in the UI

------

## What the Agent Learns Across All Three Files

**From `Category.test.ts`:**
```ts
import { DEFAULT_CATEGORIES, createCategory, isValidCategoryName } from '../../src/models/Category'
```
- Create `src/models/Category.ts`
- `DEFAULT_CATEGORIES` is an exported constant array of `CategoryAllocation[]`
- Six default categories: `Food`, `Transport`, `Rent`, `Airtime/Data`, `Entertainment`, `Miscellaneous`
- `createCategory` trims the name before validating — the whitespace test makes this explicit
- `isValidCategoryName` is an exact, case-sensitive match — not fuzzy

**From `BudgetPeriod.test.ts`:**
```ts
import { validateBudgetPeriod, isBudgetPeriodActive } from '../../src/models/BudgetPeriod'
```
- Create `src/models/BudgetPeriod.ts`
- `validateBudgetPeriod` throws on duplicate category names — a rule not present in `BudgetService` because that layer trusts data has already been validated by the model
- `startDate === endDate` is invalid — a period must span at least two days

**From `Transaction.test.ts`:**
```ts
import { validateTransaction, isExpense, isIncome } from '../../src/models/Transaction'
```
- Create `src/models/Transaction.ts`
- Symmetry rule enforced both ways — expense must NOT have `incomeSource`, income must NOT have `category`. The agent can't be lazy and only check one direction
- `isExpense` and `isIncome` are type guards, not inverses of each other by assumption — tested independently

---

## Updated Layer Order — Corrected

```
✅ src/types/index.ts          (written together)
✅ tests/models/Category.test.ts
✅ tests/models/BudgetPeriod.test.ts
✅ tests/models/Transaction.test.ts
✅ tests/utils/dateUtils.test.ts
✅ tests/utils/formatters.test.ts
✅ tests/services/StorageService.test.ts
✅ tests/services/BudgetService.test.ts
✅ tests/services/AlertService.test.ts
✅ tests/services/TransactionService.test.ts
⬜ tests/ui/components/CategoryBar.test.tsx
⬜ tests/ui/components/AlertBanner.test.tsx
⬜ tests/ui/screens/Dashboard.test.tsx
```

