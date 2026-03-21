/* ## What TransactionService Needs to Do

Before writing a single test, let me map out every responsibility:

1. **`addTransaction`** — validates input, generates a UUID, returns a new `Transaction`. Must enforce: positive amount, expense needs a category, income needs an `incomeSource`, category must exist in the current budget period.
2. **`deleteTransaction`** — removes a transaction by ID from the array, returns the updated array. Throws if ID not found.
3. **`getTransactionsForPeriod`** — filters a transactions array to only those within a `BudgetPeriod`'s date range.
4. **`getTransactionsByCategory`** — from an already-filtered set, returns only expenses matching a category name.
5. **`getTransactionsByType`** — filters by `TransactionType` — income or expense.
6. **`getTotalByType`** — sums amounts for a given type. Pure arithmetic — no date filtering, that's the caller's job.
7. **`getIncomeBreakdown`** — groups income transactions by `incomeSource`, returns a map of source → total. Drives the Income screen's breakdown display.

------

## What the Agent Learns From This File

From the import:
```ts
import { TransactionService } from '../../src/services/TransactionService'
```
- Create `src/services/TransactionService.ts`, export a **class** `TransactionService`
- No constructor dependencies

From the tests the agent learns several critical contracts:

**`addTransaction` signature** — takes two arguments: an input object (everything except `id`) and the active `BudgetPeriod`. The period is needed to validate category existence.

**Validation order matters** — the agent must validate in a sensible sequence. Amount → type-specific rules → description. Tests enforce each rule independently so the agent can't collapse them.

**`deleteTransaction` is immutable** — the "does not mutate the original array" test explicitly enforces this. The agent must return a new array, not splice the original.

**`getTotalByType` has no date filtering** — the last test in that group is a deliberate documentation test. It says: *this function is dumb — it sums whatever you give it.* The caller filters first. This prevents the agent from being "clever" and adding filtering where it doesn't belong.

**`getIncomeBreakdown` return type** — `Record<IncomeSource, number>` but only with keys that have transactions. The "does not include a key for an income source with no transactions" test enforces sparse objects over a fully initialized map.

---

## Place This File At

```
tests/services/TransactionService.test.ts
```

---

## Where We Are

All service tests are done. Here's the full picture:

```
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

 */


import { randomUUID } from 'node:crypto'
import { TransactionType } from '../types/index'
import type { BudgetPeriod, IncomeSource, Transaction } from '../types/index'
import { isValidCategoryName } from '../models/Category'
import { validateTransaction } from '../models/Transaction'

type NewTransactionInput = Omit<Transaction, 'id'>

export class TransactionService {
  addTransaction(input: NewTransactionInput, budgetPeriod: BudgetPeriod): Transaction {
    const id = randomUUID()

    if (input.type === TransactionType.Expense) {
      const transaction: Transaction = { ...input, id, incomeSource: null }
      validateTransaction(transaction)

      const category = transaction.category
      if (category === null || !isValidCategoryName(category, budgetPeriod.categories)) {
        throw new Error(`Category "${category ?? ''}" does not exist in the current budget period`)
      }

      return transaction
    }

    const transaction: Transaction = { ...input, id, category: null }
    validateTransaction(transaction)

    return transaction
  }

  deleteTransaction(transactions: Transaction[], transactionId: string): Transaction[] {
    const exists = transactions.some(t => t.id === transactionId)
    if (!exists) throw new Error(`Transaction with id "${transactionId}" not found`)
    return transactions.filter(t => t.id !== transactionId)
  }

  getTransactionsForPeriod(transactions: Transaction[], period: BudgetPeriod): Transaction[] {
    return transactions.filter(t => t.date >= period.startDate && t.date <= period.endDate)
  }

  getTransactionsByCategory(transactions: Transaction[], category: string): Transaction[] {
    return transactions.filter(
      t => t.type === TransactionType.Expense && t.category === category,
    )
  }

  getTransactionsByType(transactions: Transaction[], type: typeof TransactionType[keyof typeof TransactionType]): Transaction[] {
    return transactions.filter(t => t.type === type)
  }

  getTotalByType(transactions: Transaction[], type: typeof TransactionType[keyof typeof TransactionType]): number {
    return transactions
      .filter(t => t.type === type)
      .reduce((total, t) => total + t.amount, 0)
  }

  getIncomeBreakdown(transactions: Transaction[]): Partial<Record<IncomeSource, number>> {
    const breakdown: Partial<Record<IncomeSource, number>> = {}

    for (const transaction of transactions) {
      if (transaction.type !== TransactionType.Income) continue
      if (transaction.incomeSource === null) continue

      const source = transaction.incomeSource
      breakdown[source] = (breakdown[source] ?? 0) + transaction.amount
    }

    return breakdown
  }
}
