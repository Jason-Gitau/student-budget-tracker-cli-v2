// tests/services/BudgetService.test.ts
import { describe, it, expect } from 'vitest'
import { BudgetService } from '../../src/services/BudgetService'
import {
  BudgetPeriod,
  Transaction,
  PeriodType,
  TransactionType,
  IncomeSource,
  AlertLevel,
} from '../../src/types/index'

// ─────────────────────────────────────────────
// Shared test fixtures
// ─────────────────────────────────────────────

const marchBudget: BudgetPeriod = {
  id: '2026-03',
  periodType: PeriodType.Monthly,
  startDate: '2026-03-01',
  endDate: '2026-03-31',
  totalAllocated: 15000,
  categories: [
    { name: 'Food', allocated: 5000 },
    { name: 'Transport', allocated: 2000 },
    { name: 'Rent', allocated: 5000 },
    { name: 'Airtime/Data', allocated: 1000 },
    { name: 'Miscellaneous', allocated: 2000 },
  ],
}

const februaryBudget: BudgetPeriod = {
  id: '2026-02',
  periodType: PeriodType.Monthly,
  startDate: '2026-02-01',
  endDate: '2026-02-28',
  totalAllocated: 12000,
  categories: [
    { name: 'Food', allocated: 4000 },
    { name: 'Transport', allocated: 2000 },
    { name: 'Rent', allocated: 5000 },
    { name: 'Miscellaneous', allocated: 1000 },
  ],
}

const semesterBudget: BudgetPeriod = {
  id: '2026-S1',
  periodType: PeriodType.Semester,
  startDate: '2026-01-01',
  endDate: '2026-06-30',
  totalAllocated: 80000,
  categories: [
    { name: 'Food', allocated: 30000 },
    { name: 'Rent', allocated: 30000 },
    { name: 'Miscellaneous', allocated: 20000 },
  ],
}

// Transactions strictly within March 2026
const marchTransactions: Transaction[] = [
  {
    id: 'txn-001',
    date: '2026-03-01',
    type: TransactionType.Income,
    amount: 18000,
    category: null,
    description: 'HELB disbursement',
    incomeSource: IncomeSource.HELB,
  },
  {
    id: 'txn-002',
    date: '2026-03-05',
    type: TransactionType.Expense,
    amount: 4500,
    category: 'Food',
    description: 'Weekly groceries',
    incomeSource: null,
  },
  {
    id: 'txn-003',
    date: '2026-03-10',
    type: TransactionType.Expense,
    amount: 1800,
    category: 'Transport',
    description: 'Matatu fare for the week',
    incomeSource: null,
  },
  {
    id: 'txn-004',
    date: '2026-03-15',
    type: TransactionType.Income,
    amount: 2000,
    category: null,
    description: 'Freelance gig',
    incomeSource: IncomeSource.SideHustle,
  },
  {
    id: 'txn-005',
    date: '2026-03-20',
    type: TransactionType.Expense,
    amount: 5000,
    category: 'Rent',
    description: 'Monthly rent',
    incomeSource: null,
  },
]

// Transaction from a different period — should be excluded from March calculations
const februaryTransaction: Transaction = {
  id: 'txn-006',
  date: '2026-02-20',
  type: TransactionType.Expense,
  amount: 3000,
  category: 'Food',
  description: 'February groceries',
  incomeSource: null,
}

const service = new BudgetService()

// ─────────────────────────────────────────────
// createBudgetPeriod
// ─────────────────────────────────────────────
describe('BudgetService.createBudgetPeriod', () => {
  it('creates a valid monthly budget period with the correct ID format', () => {
    const period = service.createBudgetPeriod({
      periodType: PeriodType.Monthly,
      date: '2026-03-21',
      totalAllocated: 15000,
      categories: [
        { name: 'Food', allocated: 10000 },
        { name: 'Transport', allocated: 5000 },
      ],
    })

    expect(period.id).toBe('2026-03')
  })

  it('creates a monthly period with the correct startDate and endDate', () => {
    const period = service.createBudgetPeriod({
      periodType: PeriodType.Monthly,
      date: '2026-03-21',
      totalAllocated: 15000,
      categories: [{ name: 'Food', allocated: 15000 }],
    })

    expect(period.startDate).toBe('2026-03-01')
    expect(period.endDate).toBe('2026-03-31')
  })

  it('creates a valid semester budget period with the correct ID format', () => {
    const period = service.createBudgetPeriod({
      periodType: PeriodType.Semester,
      date: '2026-03-21',
      totalAllocated: 80000,
      categories: [{ name: 'Food', allocated: 80000 }],
    })

    expect(period.id).toBe('2026-S1')
  })

  it('creates a semester period with the correct startDate and endDate for S1', () => {
    const period = service.createBudgetPeriod({
      periodType: PeriodType.Semester,
      date: '2026-03-21',
      totalAllocated: 80000,
      categories: [{ name: 'Food', allocated: 80000 }],
    })

    expect(period.startDate).toBe('2026-01-01')
    expect(period.endDate).toBe('2026-06-30')
  })

  it('creates a semester period with correct dates for S2', () => {
    const period = service.createBudgetPeriod({
      periodType: PeriodType.Semester,
      date: '2026-09-01',
      totalAllocated: 80000,
      categories: [{ name: 'Food', allocated: 80000 }],
    })

    expect(period.id).toBe('2026-S2')
    expect(period.startDate).toBe('2026-07-01')
    expect(period.endDate).toBe('2026-12-31')
  })

  it('includes the provided categories on the created period', () => {
    const categories = [
      { name: 'Food', allocated: 8000 },
      { name: 'Transport', allocated: 4000 },
      { name: 'Rent', allocated: 3000 },
    ]

    const period = service.createBudgetPeriod({
      periodType: PeriodType.Monthly,
      date: '2026-03-01',
      totalAllocated: 15000,
      categories,
    })

    expect(period.categories).toEqual(categories)
  })

  it('throws when total category allocations exceed totalAllocated', () => {
    expect(() =>
      service.createBudgetPeriod({
        periodType: PeriodType.Monthly,
        date: '2026-03-01',
        totalAllocated: 10000,
        categories: [
          { name: 'Food', allocated: 8000 },
          { name: 'Transport', allocated: 5000 }, // 13000 > 10000
        ],
      })
    ).toThrow('Category allocations exceed total budget')
  })

  it('does not throw when category allocations exactly equal totalAllocated', () => {
    expect(() =>
      service.createBudgetPeriod({
        periodType: PeriodType.Monthly,
        date: '2026-03-01',
        totalAllocated: 10000,
        categories: [
          { name: 'Food', allocated: 6000 },
          { name: 'Transport', allocated: 4000 },
        ],
      })
    ).not.toThrow()
  })

  it('throws when totalAllocated is zero or negative', () => {
    expect(() =>
      service.createBudgetPeriod({
        periodType: PeriodType.Monthly,
        date: '2026-03-01',
        totalAllocated: 0,
        categories: [],
      })
    ).toThrow('Total allocated budget must be greater than zero')
  })

  it('throws when no categories are provided', () => {
    expect(() =>
      service.createBudgetPeriod({
        periodType: PeriodType.Monthly,
        date: '2026-03-01',
        totalAllocated: 15000,
        categories: [],
      })
    ).toThrow('At least one category is required')
  })
})

// ─────────────────────────────────────────────
// getActivePeriod
// ─────────────────────────────────────────────
describe('BudgetService.getActivePeriod', () => {
  const budgets = [februaryBudget, marchBudget, semesterBudget]

  it('returns the period whose date range contains the given date', () => {
    const result = service.getActivePeriod(budgets, '2026-03-21')
    expect(result?.id).toBe('2026-03')
  })

  it('returns the correct period when date is on the start boundary', () => {
    const result = service.getActivePeriod(budgets, '2026-03-01')
    expect(result?.id).toBe('2026-03')
  })

  it('returns the correct period when date is on the end boundary', () => {
    const result = service.getActivePeriod(budgets, '2026-03-31')
    expect(result?.id).toBe('2026-03')
  })

  it('returns a different period when the date falls in February', () => {
    const result = service.getActivePeriod(budgets, '2026-02-15')
    expect(result?.id).toBe('2026-02')
  })

  it('returns null when no period contains the given date', () => {
    const result = service.getActivePeriod(budgets, '2025-06-01')
    expect(result).toBeNull()
  })

  it('returns null for an empty budgets array', () => {
    const result = service.getActivePeriod([], '2026-03-21')
    expect(result).toBeNull()
  })

  it('returns the semester period when a monthly period is not available', () => {
    const result = service.getActivePeriod([semesterBudget], '2026-03-21')
    expect(result?.id).toBe('2026-S1')
  })
})

// ─────────────────────────────────────────────
// getPeriodById
// ─────────────────────────────────────────────
describe('BudgetService.getPeriodById', () => {
  const budgets = [februaryBudget, marchBudget, semesterBudget]

  it('returns the correct budget period by ID', () => {
    expect(service.getPeriodById(budgets, '2026-03')).toEqual(marchBudget)
  })

  it('returns a semester period by its ID', () => {
    expect(service.getPeriodById(budgets, '2026-S1')).toEqual(semesterBudget)
  })

  it('returns null when the ID does not exist', () => {
    expect(service.getPeriodById(budgets, '2026-05')).toBeNull()
  })

  it('returns null for an empty budgets array', () => {
    expect(service.getPeriodById([], '2026-03')).toBeNull()
  })
})

// ─────────────────────────────────────────────
// computeCategorySummaries
// ─────────────────────────────────────────────
describe('BudgetService.computeCategorySummaries', () => {
  it('returns a summary for every category in the budget period', () => {
    const summaries = service.computeCategorySummaries(marchBudget, marchTransactions)
    const names = summaries.map(s => s.name)

    expect(names).toContain('Food')
    expect(names).toContain('Transport')
    expect(names).toContain('Rent')
    expect(summaries).toHaveLength(marchBudget.categories.length)
  })

  it('computes the correct spent amount for a category', () => {
    const summaries = service.computeCategorySummaries(marchBudget, marchTransactions)
    const food = summaries.find(s => s.name === 'Food')

    expect(food?.spent).toBe(4500)
  })

  it('computes the correct remaining amount for a category', () => {
    const summaries = service.computeCategorySummaries(marchBudget, marchTransactions)
    const food = summaries.find(s => s.name === 'Food')

    expect(food?.remaining).toBe(500) // 5000 - 4500
  })

  it('computes the correct percentageSpent for a category', () => {
    const summaries = service.computeCategorySummaries(marchBudget, marchTransactions)
    const food = summaries.find(s => s.name === 'Food')

    expect(food?.percentageSpent).toBe(90) // 4500 / 5000 * 100
  })

  it('shows a negative remaining when a category is overspent', () => {
    const overspentTransaction: Transaction = {
      id: 'txn-overspent',
      date: '2026-03-25',
      type: TransactionType.Expense,
      amount: 2500, // 1800 + 2500 = 4300 > allocated 2000
      category: 'Transport',
      description: 'Extra trips',
      incomeSource: null,
    }

    const summaries = service.computeCategorySummaries(marchBudget, [
      ...marchTransactions,
      overspentTransaction,
    ])

    const transport = summaries.find(s => s.name === 'Transport')
    expect(transport?.remaining).toBe(-2300) // 2000 - 4300
    expect(transport?.percentageSpent).toBe(215) // 4300 / 2000 * 100
  })

  it('does not count income transactions toward category spending', () => {
    const summaries = service.computeCategorySummaries(marchBudget, marchTransactions)
    const food = summaries.find(s => s.name === 'Food')

    // Only txn-002 (expense, KES 4500) should be counted — not HELB or side hustle
    expect(food?.spent).toBe(4500)
  })

  it('excludes transactions that fall outside the period date range', () => {
    const summaries = service.computeCategorySummaries(marchBudget, [
      ...marchTransactions,
      februaryTransaction, // date: 2026-02-20 — outside March
    ])

    const food = summaries.find(s => s.name === 'Food')
    expect(food?.spent).toBe(4500) // februaryTransaction must not be counted
  })

  it('returns zero spent and full allocated as remaining for untouched categories', () => {
    const summaries = service.computeCategorySummaries(marchBudget, marchTransactions)
    const airtime = summaries.find(s => s.name === 'Airtime/Data')

    expect(airtime?.spent).toBe(0)
    expect(airtime?.remaining).toBe(1000)
    expect(airtime?.percentageSpent).toBe(0)
  })

  it('returns empty array when the budget has no categories', () => {
    const emptyBudget: BudgetPeriod = { ...marchBudget, categories: [] }
    const summaries = service.computeCategorySummaries(emptyBudget, marchTransactions)

    expect(summaries).toEqual([])
  })

  it('returns correct summaries when the transactions array is empty', () => {
    const summaries = service.computeCategorySummaries(marchBudget, [])
    summaries.forEach(summary => {
      expect(summary.spent).toBe(0)
      expect(summary.remaining).toBe(summary.allocated)
      expect(summary.percentageSpent).toBe(0)
    })
  })
})

// ─────────────────────────────────────────────
// computePeriodSummary
// ─────────────────────────────────────────────
describe('BudgetService.computePeriodSummary', () => {
  it('computes the correct totalIncome for the period', () => {
    const summary = service.computePeriodSummary(marchBudget, marchTransactions, 80)

    // txn-001 (18000 HELB) + txn-004 (2000 SideHustle) = 20000
    expect(summary.totalIncome).toBe(20000)
  })

  it('computes the correct totalExpenses for the period', () => {
    const summary = service.computePeriodSummary(marchBudget, marchTransactions, 80)

    // txn-002 (4500) + txn-003 (1800) + txn-005 (5000) = 11300
    expect(summary.totalExpenses).toBe(11300)
  })

  it('computes the correct netBalance for the period', () => {
    const summary = service.computePeriodSummary(marchBudget, marchTransactions, 80)

    // totalIncome - totalExpenses = 20000 - 11300 = 8700
    expect(summary.netBalance).toBe(8700)
  })

  it('includes the original budget period on the summary', () => {
    const summary = service.computePeriodSummary(marchBudget, marchTransactions, 80)

    expect(summary.period).toEqual(marchBudget)
  })

  it('includes computed category summaries', () => {
    const summary = service.computePeriodSummary(marchBudget, marchTransactions, 80)

    expect(summary.categories).toHaveLength(marchBudget.categories.length)
  })

  it('excludes income transactions from totalExpenses', () => {
    const summary = service.computePeriodSummary(marchBudget, marchTransactions, 80)

    // HELB and SideHustle must not appear in expenses
    expect(summary.totalExpenses).toBe(11300)
  })

  it('excludes transactions outside the period from all totals', () => {
    const summary = service.computePeriodSummary(
      marchBudget,
      [...marchTransactions, februaryTransaction],
      80
    )

    expect(summary.totalExpenses).toBe(11300) // februaryTransaction must not be counted
  })

  it('fires a Warning alert for a category at the configured threshold', () => {
    // Food: 4500 / 5000 = 90% — above 80% threshold → Warning
    const summary = service.computePeriodSummary(marchBudget, marchTransactions, 80)
    const foodAlert = summary.alerts.find(a => a.categoryName === 'Food')

    expect(foodAlert).toBeDefined()
    expect(foodAlert?.level).toBe(AlertLevel.Warning)
  })

  it('fires a Critical alert for an overspent category', () => {
    const overspentTransaction: Transaction = {
      id: 'txn-over',
      date: '2026-03-22',
      type: TransactionType.Expense,
      amount: 600, // Food: 4500 + 600 = 5100 > 5000 allocated
      category: 'Food',
      description: 'Extra food',
      incomeSource: null,
    }

    const summary = service.computePeriodSummary(
      marchBudget,
      [...marchTransactions, overspentTransaction],
      80
    )

    const foodAlert = summary.alerts.find(a => a.categoryName === 'Food')
    expect(foodAlert?.level).toBe(AlertLevel.Critical)
  })

  it('does not fire an alert for a category below the threshold', () => {
    const summary = service.computePeriodSummary(marchBudget, marchTransactions, 80)

    // Transport: 1800 / 2000 = 90% — this IS above 80%
    // Rent: 5000 / 5000 = 100% — Critical
    // Airtime/Data: 0 / 1000 = 0% — no alert
    const airtimeAlert = summary.alerts.find(a => a.categoryName === 'Airtime/Data')
    expect(airtimeAlert).toBeUndefined()
  })

  it('fires no alerts when all categories are below the threshold', () => {
    // Only a small expense — well under any threshold
    const smallExpense: Transaction = {
      id: 'txn-small',
      date: '2026-03-05',
      type: TransactionType.Expense,
      amount: 100,
      category: 'Food',
      description: 'Snack',
      incomeSource: null,
    }

    const summary = service.computePeriodSummary(marchBudget, [smallExpense], 80)
    expect(summary.alerts).toHaveLength(0)
  })

  it('returns zero totals and no alerts for an empty transactions array', () => {
    const summary = service.computePeriodSummary(marchBudget, [], 80)

    expect(summary.totalIncome).toBe(0)
    expect(summary.totalExpenses).toBe(0)
    expect(summary.netBalance).toBe(0)
    expect(summary.alerts).toHaveLength(0)
  })

  it('respects a custom alert threshold — fires at 50% when threshold is 50', () => {
    // Food: 4500 / 5000 = 90% — above 50%
    // With default 80 threshold this also fires, but with 50 it fires earlier
    // Use a smaller expense to demonstrate: 2600 / 5000 = 52% > 50% threshold
    const smallFoodExpense: Transaction = {
      id: 'txn-threshold',
      date: '2026-03-05',
      type: TransactionType.Expense,
      amount: 2600,
      category: 'Food',
      description: 'Midpoint groceries',
      incomeSource: null,
    }

    const summary = service.computePeriodSummary(marchBudget, [smallFoodExpense], 50)
    const foodAlert = summary.alerts.find(a => a.categoryName === 'Food')

    expect(foodAlert).toBeDefined()
    expect(foodAlert?.level).toBe(AlertLevel.Warning)
  })
})