/* ## What BudgetService Needs to Do

This is the core business logic layer. Let me think through every responsibility carefully:

1. **`createBudgetPeriod`** — takes input params, auto-generates the `id`, `startDate`, `endDate` from the date + periodType, validates that category allocations don't exceed `totalAllocated`.
2. **`getActivePeriod`** — given all budgets + a date string, returns the period whose range contains that date. Returns `null` if none found.
3. **`getPeriodById`** — simple lookup by ID from the budgets array.
4. **`computeCategorySummaries`** — given a `BudgetPeriod` + `Transaction[]`, computes `CategorySummary[]`. Must filter transactions by date range AND by type (only expenses count toward category spending).
5. **`computePeriodSummary`** — the full picture. Takes `period` + `transactions` + `alertThreshold`, assembles the complete `PeriodSummary` including alerts. Takes `alertThreshold` directly so this stays self-contained without depending on `AlertService`.

---

## One Design Decision to Note

`computePeriodSummary` takes `alertThreshold` as a parameter and computes alerts inline. This keeps `BudgetService` tests self-contained — no need to mock `AlertService` here. `AlertService` will then test the same threshold logic in pure isolation. Both are right, from different angles.

------

## What the Agent Learns From This File

From the import:
```ts
import { BudgetService } from '../../src/services/BudgetService'
```
- Create `src/services/BudgetService.ts`, export a **class** `BudgetService`
- It has no constructor dependencies — instantiated with `new BudgetService()`
- It internally imports from `dateUtils` to handle date ranges and period ID generation — the agent infers this from seeing `'2026-03'` IDs and date ranges produced correctly

From the tests the agent learns critical behavior rules:
- `computeCategorySummaries` must filter by **both** date range AND transaction type — two separate tests enforce this independently
- `remaining` can go negative — the overspent test makes this explicit
- `computePeriodSummary` takes `alertThreshold: number` as its third parameter
- `Warning` fires when `percentageSpent >= threshold && percentageSpent < 100`
- `Critical` fires when `percentageSpent >= 100`
- `februaryTransaction` appearing in multiple tests as the "outside period" fixture teaches the agent that date filtering must be airtight

---



---

*/


import { AlertLevel, TransactionType } from '../types/index'
import type {
  Alert,
  BudgetPeriod,
  CategoryAllocation,
  CategorySummary,
  PeriodSummary,
  PeriodType,
  Transaction,
} from '../types/index'
import { validateBudgetPeriod } from '../models/BudgetPeriod'
import {
  generateMonthlyPeriodId,
  generateSemesterPeriodId,
  getMonthDateRange,
  getSemesterDateRange,
  isDateInPeriod,
} from '../utils/dateUtils'

type CreateBudgetPeriodInput = {
  periodType: PeriodType
  date: string
  totalAllocated: number
  categories: CategoryAllocation[]
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

function transactionsInPeriod(period: BudgetPeriod, transactions: Transaction[]): Transaction[] {
  return transactions.filter(t => isDateInPeriod(t.date, period.startDate, period.endDate))
}

export class BudgetService {
  createBudgetPeriod(input: CreateBudgetPeriodInput): BudgetPeriod {
    const { periodType, date, totalAllocated, categories } = input

    if (periodType === 'monthly') {
      const id = generateMonthlyPeriodId(date)
      const { startDate, endDate } = getMonthDateRange(date)
      const period: BudgetPeriod = { id, periodType, startDate, endDate, totalAllocated, categories }
      validateBudgetPeriod(period)
      return period
    }

    const id = generateSemesterPeriodId(date)
    const { startDate, endDate } = getSemesterDateRange(date)
    const period: BudgetPeriod = { id, periodType, startDate, endDate, totalAllocated, categories }
    validateBudgetPeriod(period)
    return period
  }

  getActivePeriod(budgets: BudgetPeriod[], date: string): BudgetPeriod | null {
    if (budgets.length === 0) return null

    const matches = budgets.filter(b => isDateInPeriod(date, b.startDate, b.endDate))
    if (matches.length === 0) return null

    const monthly = matches.find(m => m.periodType === 'monthly')
    return monthly ?? matches[0] ?? null
  }

  getPeriodById(budgets: BudgetPeriod[], periodId: string): BudgetPeriod | null {
    return budgets.find(b => b.id === periodId) ?? null
  }

  computeCategorySummaries(budgetPeriod: BudgetPeriod, transactions: Transaction[]): CategorySummary[] {
    if (budgetPeriod.categories.length === 0) return []

    const periodTransactions = transactionsInPeriod(budgetPeriod, transactions)

    return budgetPeriod.categories.map(category => {
      const spent = sum(
        periodTransactions
          .filter(t => t.type === TransactionType.Expense)
          .filter(t => t.category === category.name)
          .map(t => t.amount),
      )

      const remaining = category.allocated - spent
      const percentageSpent =
        category.allocated === 0 ? 0 : (spent / category.allocated) * 100

      return {
        name: category.name,
        allocated: category.allocated,
        spent,
        remaining,
        percentageSpent,
      }
    })
  }

  computePeriodSummary(
    budgetPeriod: BudgetPeriod,
    transactions: Transaction[],
    alertThreshold: number,
  ): PeriodSummary {
    const periodTransactions = transactionsInPeriod(budgetPeriod, transactions)

    const totalIncome = sum(
      periodTransactions
        .filter(t => t.type === TransactionType.Income)
        .map(t => t.amount),
    )

    const totalExpenses = sum(
      periodTransactions
        .filter(t => t.type === TransactionType.Expense)
        .map(t => t.amount),
    )

    const categories = this.computeCategorySummaries(budgetPeriod, periodTransactions)

    const alerts: Alert[] = categories
      .filter(c => c.allocated > 0)
      .filter(c => c.percentageSpent >= alertThreshold)
      .map(c => {
        const level =
          c.percentageSpent >= 100 ? AlertLevel.Critical : AlertLevel.Warning
        return {
          categoryName: c.name,
          allocated: c.allocated,
          spent: c.spent,
          percentageSpent: c.percentageSpent,
          level,
        }
      })

    return {
      period: budgetPeriod,
      totalIncome,
      totalExpenses,
      netBalance: totalIncome - totalExpenses,
      categories,
      alerts,
    }
  }
}
