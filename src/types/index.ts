// src/types/index.ts
// Shared contract for the Student Budget CLI application.
// All services, models, and UI components import from here.

// ─────────────────────────────────────────────
// ENUMS
// ─────────────────────────────────────────────

export const PeriodType = {
  Monthly: 'monthly',
  Semester: 'semester',
} as const
export type PeriodType = (typeof PeriodType)[keyof typeof PeriodType]

export const TransactionType = {
  Income: 'income',
  Expense: 'expense',
} as const
export type TransactionType = (typeof TransactionType)[keyof typeof TransactionType]

export const IncomeSource = {
  HELB: 'HELB',
  Allowance: 'Allowance',
  SideHustle: 'SideHustle',
  Other: 'Other',
} as const
export type IncomeSource = (typeof IncomeSource)[keyof typeof IncomeSource]

export const AlertLevel = {
  Warning: 'warning',   // >= configured threshold but < 100%
  Critical: 'critical', // >= 100% (overspent)
} as const
export type AlertLevel = (typeof AlertLevel)[keyof typeof AlertLevel]

// ─────────────────────────────────────────────
// CORE DATA INTERFACES  (persisted in budget.json)
// ─────────────────────────────────────────────

/**
 * A single category's budget allocation.
 * `spent` is never stored — always computed from transactions.
 */
export interface CategoryAllocation {
  name: string
  allocated: number
}

/**
 * A budget period — either monthly or semester.
 * Monthly IDs: "YYYY-MM"  e.g. "2026-03"
 * Semester IDs: "YYYY-S1" or "YYYY-S2" e.g. "2026-S1"
 */
export interface BudgetPeriod {
  id: string
  periodType: PeriodType
  startDate: string       // ISO date string "YYYY-MM-DD"
  endDate: string         // ISO date string "YYYY-MM-DD"
  totalAllocated: number
  categories: CategoryAllocation[]
}

/**
 * A single financial event — either an income or expense.
 * - category is null for income transactions
 * - incomeSource is null for expense transactions
 */
export interface Transaction {
  id: string              // UUID v4
  date: string            // ISO date string "YYYY-MM-DD"
  type: TransactionType
  amount: number
  category: string | null
  description: string
  incomeSource: IncomeSource | null
}

/**
 * Global application settings.
 */
export interface Settings {
  currency: string        // e.g. "KES"
  alertThreshold: number  // integer 0–100, default 80
}

/**
 * Root shape of budget.json.
 * StorageService reads and writes this entire object.
 */
export interface AppData {
  settings: Settings
  budgets: BudgetPeriod[]
  transactions: Transaction[]
}

// ─────────────────────────────────────────────
// DERIVED / COMPUTED INTERFACES  (never stored)
// ─────────────────────────────────────────────

/**
 * A category with its runtime spending numbers.
 * Produced by BudgetService from a BudgetPeriod + its Transaction[].
 */
export interface CategorySummary {
  name: string
  allocated: number
  spent: number
  remaining: number       // allocated - spent (can be negative if overspent)
  percentageSpent: number // 0–100+
}

/**
 * A fired alert for a single category.
 * Produced by AlertService when percentageSpent >= threshold.
 */
export interface Alert {
  categoryName: string
  allocated: number
  spent: number
  percentageSpent: number
  level: AlertLevel
}

/**
 * Full computed summary for a budget period.
 * This is what the Dashboard screen consumes.
 */
export interface PeriodSummary {
  period: BudgetPeriod
  totalIncome: number
  totalExpenses: number
  netBalance: number      // totalIncome - totalExpenses
  categories: CategorySummary[]
  alerts: Alert[]
}


/*.

---

## The Types — Discussed First, Then Written

### Enums

Four enums cover all the discrete states in the app:

```ts
export enum PeriodType {
  Monthly = 'monthly',
  Semester = 'semester'
}

export enum TransactionType {
  Income = 'income',
  Expense = 'expense'
}

export enum IncomeSource {
  HELB = 'HELB',
  Allowance = 'Allowance',
  SideHustle = 'SideHustle',
  Other = 'Other'
}

export enum AlertLevel {
  Warning = 'warning',   // >= configured threshold, < 100%
  Critical = 'critical'  // >= 100% (overspent)
}
```

`AlertLevel` separates warning from critical — this is what drives the yellow/red color logic in the UI later.

---

### Core Data Interfaces

These map directly to what lives in the JSON file:

```ts
export interface CategoryAllocation {
  name: string
  allocated: number
}
```

Notice `CategoryAllocation` has no `spent` field. Spent is always **computed** from transactions at runtime — never stored. This avoids data going out of sync.

```ts
export interface BudgetPeriod {
  id: string              // e.g. "2026-03" for monthly, "2026-S1" for semester
  periodType: PeriodType
  startDate: string       // ISO format: "YYYY-MM-DD"
  endDate: string         // ISO format: "YYYY-MM-DD"
  totalAllocated: number
  categories: CategoryAllocation[]
}

export interface Transaction {
  id: string              // UUID
  date: string            // ISO format: "YYYY-MM-DD"
  type: TransactionType
  amount: number
  category: string | null       // null for income transactions
  description: string
  incomeSource: IncomeSource | null  // null for expense transactions
}

export interface Settings {
  currency: string        // e.g. "KES"
  alertThreshold: number  // 0–100, default 80
}

export interface AppData {
  settings: Settings
  budgets: BudgetPeriod[]
  transactions: Transaction[]
}
```

`AppData` is the **root shape** of `budget.json`. `StorageService` reads and writes this entire object.

---

### Computed/Derived Interfaces

These are **never stored** — they're returned by services after crunching the raw data:

```ts
export interface CategorySummary {
  name: string
  allocated: number
  spent: number
  remaining: number
  percentageSpent: number
}

export interface Alert {
  categoryName: string
  allocated: number
  spent: number
  percentageSpent: number
  level: AlertLevel
}

export interface PeriodSummary {
  period: BudgetPeriod
  totalIncome: number
  totalExpenses: number
  netBalance: number
  categories: CategorySummary[]
  alerts: Alert[]
}
```

`PeriodSummary` is what the Dashboard screen consumes. It gets computed by `BudgetService` combining a `BudgetPeriod` + its relevant `Transaction[]`.

---
1. tests/utils/dateUtils.test.ts
2. tests/utils/formatters.test.ts
3. tests/services/StorageService.test.ts
4. tests/services/BudgetService.test.ts
5. tests/services/AlertService.test.ts
6. tests/services/TransactionService.test.ts
7. tests/ui/components/CategoryBar.test.tsx
8. tests/ui/components/AlertBanner.test.tsx
9. tests/ui/screens/Dashboard.test.tsx


## What the Agent Knows From This File Alone

Once the agent sees this file, it can infer:
- `StorageService` reads/writes `AppData`
- `BudgetService` takes `BudgetPeriod` + `Transaction[]` and produces `PeriodSummary` + `CategorySummary[]`
- `AlertService` takes `CategorySummary[]` + a threshold and produces `Alert[]`
- `Transaction.category` being nullable means income transactions skip category logic
- IDs follow a naming convention it should respect



  */
