// tests/services/TransactionService.test.ts
import { describe, it, expect } from 'vitest'
import { TransactionService } from '../../src/services/TransactionService'
import {
  BudgetPeriod,
  Transaction,
  PeriodType,
  TransactionType,
  IncomeSource,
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
    { name: 'Miscellaneous', allocated: 3000 },
  ],
}

const transactions: Transaction[] = [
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
    description: 'Matatu fare',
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
  {
    id: 'txn-006',
    date: '2026-03-25',
    type: TransactionType.Income,
    amount: 1000,
    category: null,
    description: 'Pocket money',
    incomeSource: IncomeSource.Allowance,
  },
  // Outside March — must be excluded from period-scoped operations
  {
    id: 'txn-007',
    date: '2026-02-20',
    type: TransactionType.Expense,
    amount: 3000,
    category: 'Food',
    description: 'February groceries',
    incomeSource: null,
  },
  {
    id: 'txn-008',
    date: '2026-04-01',
    type: TransactionType.Expense,
    amount: 500,
    category: 'Miscellaneous',
    description: 'April miscellaneous',
    incomeSource: null,
  },
]

const service = new TransactionService()

// ─────────────────────────────────────────────
// addTransaction
// ─────────────────────────────────────────────
describe('TransactionService.addTransaction', () => {
  // ── Happy paths ──

  it('returns a valid Transaction object for a valid expense input', () => {
    const result = service.addTransaction(
      {
        date: '2026-03-21',
        type: TransactionType.Expense,
        amount: 200,
        category: 'Food',
        description: 'Lunch',
        incomeSource: null,
      },
      marchBudget
    )

    expect(result.type).toBe(TransactionType.Expense)
    expect(result.amount).toBe(200)
    expect(result.category).toBe('Food')
    expect(result.description).toBe('Lunch')
    expect(result.incomeSource).toBeNull()
  })

  it('returns a valid Transaction object for a valid income input', () => {
    const result = service.addTransaction(
      {
        date: '2026-03-01',
        type: TransactionType.Income,
        amount: 18000,
        category: null,
        description: 'HELB disbursement',
        incomeSource: IncomeSource.HELB,
      },
      marchBudget
    )

    expect(result.type).toBe(TransactionType.Income)
    expect(result.incomeSource).toBe(IncomeSource.HELB)
    expect(result.category).toBeNull()
  })

  it('generates a non-empty string UUID as the transaction ID', () => {
    const result = service.addTransaction(
      {
        date: '2026-03-21',
        type: TransactionType.Expense,
        amount: 150,
        category: 'Food',
        description: 'Snack',
        incomeSource: null,
      },
      marchBudget
    )

    expect(typeof result.id).toBe('string')
    expect(result.id.length).toBeGreaterThan(0)
  })

  it('generates unique IDs for two separate transactions', () => {
    const input = {
      date: '2026-03-21',
      type: TransactionType.Expense,
      amount: 150,
      category: 'Food',
      description: 'Snack',
      incomeSource: null,
    }

    const first = service.addTransaction(input, marchBudget)
    const second = service.addTransaction(input, marchBudget)

    expect(first.id).not.toBe(second.id)
  })

  it('preserves the exact date string provided', () => {
    const result = service.addTransaction(
      {
        date: '2026-03-21',
        type: TransactionType.Expense,
        amount: 150,
        category: 'Food',
        description: 'Snack',
        incomeSource: null,
      },
      marchBudget
    )

    expect(result.date).toBe('2026-03-21')
  })

  // ── Validation: amount ──

  it('throws when amount is zero', () => {
    expect(() =>
      service.addTransaction(
        {
          date: '2026-03-21',
          type: TransactionType.Expense,
          amount: 0,
          category: 'Food',
          description: 'Zero amount',
          incomeSource: null,
        },
        marchBudget
      )
    ).toThrow('Amount must be greater than zero')
  })

  it('throws when amount is negative', () => {
    expect(() =>
      service.addTransaction(
        {
          date: '2026-03-21',
          type: TransactionType.Expense,
          amount: -100,
          category: 'Food',
          description: 'Negative amount',
          incomeSource: null,
        },
        marchBudget
      )
    ).toThrow('Amount must be greater than zero')
  })

  // ── Validation: expense rules ──

  it('throws when an expense has no category', () => {
    expect(() =>
      service.addTransaction(
        {
          date: '2026-03-21',
          type: TransactionType.Expense,
          amount: 200,
          category: null,
          description: 'No category',
          incomeSource: null,
        },
        marchBudget
      )
    ).toThrow('Expense transactions must have a category')
  })

  it('throws when an expense category does not exist in the budget period', () => {
    expect(() =>
      service.addTransaction(
        {
          date: '2026-03-21',
          type: TransactionType.Expense,
          amount: 200,
          category: 'Entertainment', // not in marchBudget
          description: 'Movie night',
          incomeSource: null,
        },
        marchBudget
      )
    ).toThrow('Category "Entertainment" does not exist in the current budget period')
  })

  it('does not throw when an expense category exists in the budget period', () => {
    expect(() =>
      service.addTransaction(
        {
          date: '2026-03-21',
          type: TransactionType.Expense,
          amount: 200,
          category: 'Food',
          description: 'Valid category',
          incomeSource: null,
        },
        marchBudget
      )
    ).not.toThrow()
  })

  // ── Validation: income rules ──

  it('throws when an income transaction has no incomeSource', () => {
    expect(() =>
      service.addTransaction(
        {
          date: '2026-03-01',
          type: TransactionType.Income,
          amount: 5000,
          category: null,
          description: 'Missing source',
          incomeSource: null,
        },
        marchBudget
      )
    ).toThrow('Income transactions must have an income source')
  })

  it('does not throw when income has a valid incomeSource', () => {
    expect(() =>
      service.addTransaction(
        {
          date: '2026-03-01',
          type: TransactionType.Income,
          amount: 5000,
          category: null,
          description: 'Allowance',
          incomeSource: IncomeSource.Allowance,
        },
        marchBudget
      )
    ).not.toThrow()
  })

  // ── Validation: description ──

  it('throws when description is an empty string', () => {
    expect(() =>
      service.addTransaction(
        {
          date: '2026-03-21',
          type: TransactionType.Expense,
          amount: 200,
          category: 'Food',
          description: '',
          incomeSource: null,
        },
        marchBudget
      )
    ).toThrow('Description cannot be empty')
  })

  it('throws when description is only whitespace', () => {
    expect(() =>
      service.addTransaction(
        {
          date: '2026-03-21',
          type: TransactionType.Expense,
          amount: 200,
          category: 'Food',
          description: '   ',
          incomeSource: null,
        },
        marchBudget
      )
    ).toThrow('Description cannot be empty')
  })
})

// ─────────────────────────────────────────────
// deleteTransaction
// ─────────────────────────────────────────────
describe('TransactionService.deleteTransaction', () => {
  it('returns an array without the deleted transaction', () => {
    const result = service.deleteTransaction(transactions, 'txn-002')

    expect(result.find(t => t.id === 'txn-002')).toBeUndefined()
  })

  it('returns an array with one fewer item after deletion', () => {
    const result = service.deleteTransaction(transactions, 'txn-002')

    expect(result).toHaveLength(transactions.length - 1)
  })

  it('does not mutate the original transactions array', () => {
    const originalLength = transactions.length
    service.deleteTransaction(transactions, 'txn-002')

    expect(transactions).toHaveLength(originalLength)
  })

  it('preserves all other transactions after deletion', () => {
    const result = service.deleteTransaction(transactions, 'txn-002')
    const remainingIds = result.map(t => t.id)

    expect(remainingIds).toContain('txn-001')
    expect(remainingIds).toContain('txn-003')
    expect(remainingIds).toContain('txn-004')
  })

  it('throws when the transaction ID does not exist', () => {
    expect(() =>
      service.deleteTransaction(transactions, 'txn-nonexistent')
    ).toThrow('Transaction with id "txn-nonexistent" not found')
  })

  it('throws when trying to delete from an empty array', () => {
    expect(() =>
      service.deleteTransaction([], 'txn-001')
    ).toThrow('Transaction with id "txn-001" not found')
  })
})

// ─────────────────────────────────────────────
// getTransactionsForPeriod
// ─────────────────────────────────────────────
describe('TransactionService.getTransactionsForPeriod', () => {
  it('returns only transactions within the period date range', () => {
    const result = service.getTransactionsForPeriod(transactions, marchBudget)

    result.forEach(t => {
      expect(t.date >= marchBudget.startDate).toBe(true)
      expect(t.date <= marchBudget.endDate).toBe(true)
    })
  })

  it('excludes transactions from before the period', () => {
    const result = service.getTransactionsForPeriod(transactions, marchBudget)

    expect(result.find(t => t.id === 'txn-007')).toBeUndefined()
  })

  it('excludes transactions from after the period', () => {
    const result = service.getTransactionsForPeriod(transactions, marchBudget)

    expect(result.find(t => t.id === 'txn-008')).toBeUndefined()
  })

  it('includes transactions on the start boundary date', () => {
    const result = service.getTransactionsForPeriod(transactions, marchBudget)

    // txn-001 is on 2026-03-01 — the exact start date
    expect(result.find(t => t.id === 'txn-001')).toBeDefined()
  })

  it('includes transactions on the end boundary date', () => {
    const onEndDate: Transaction = {
      id: 'txn-boundary',
      date: '2026-03-31',
      type: TransactionType.Expense,
      amount: 100,
      category: 'Miscellaneous',
      description: 'Last day purchase',
      incomeSource: null,
    }

    const result = service.getTransactionsForPeriod(
      [...transactions, onEndDate],
      marchBudget
    )

    expect(result.find(t => t.id === 'txn-boundary')).toBeDefined()
  })

  it('returns the correct count of transactions for the period', () => {
    const result = service.getTransactionsForPeriod(transactions, marchBudget)

    // txn-001 through txn-006 are in March; txn-007 and txn-008 are outside
    expect(result).toHaveLength(6)
  })

  it('returns an empty array when no transactions fall in the period', () => {
    const result = service.getTransactionsForPeriod([], marchBudget)

    expect(result).toEqual([])
  })
})

// ─────────────────────────────────────────────
// getTransactionsByCategory
// ─────────────────────────────────────────────
describe('TransactionService.getTransactionsByCategory', () => {
  // Use only the March transactions for these tests
  const marchOnly = transactions.filter(
    t => t.date >= marchBudget.startDate && t.date <= marchBudget.endDate
  )

  it('returns only expense transactions matching the given category', () => {
    const result = service.getTransactionsByCategory(marchOnly, 'Food')

    expect(result).toHaveLength(1)
    expect(result[0].id).toBe('txn-002')
  })

  it('returns an empty array when no transactions match the category', () => {
    const result = service.getTransactionsByCategory(marchOnly, 'Airtime/Data')

    expect(result).toHaveLength(0)
  })

  it('never includes income transactions even if a matching category were set', () => {
    // Construct a contrived income transaction with a category field set
    // (invalid per business rules, but tests the filter is type-aware)
    const contrivedIncome: Transaction = {
      id: 'txn-contrived',
      date: '2026-03-10',
      type: TransactionType.Income,
      amount: 500,
      category: 'Food', // invalid but tests the guard
      description: 'Contrived',
      incomeSource: IncomeSource.Other,
    }

    const result = service.getTransactionsByCategory(
      [...marchOnly, contrivedIncome],
      'Food'
    )

    expect(result.find(t => t.id === 'txn-contrived')).toBeUndefined()
  })

  it('returns multiple transactions when more than one expense shares a category', () => {
    const extraFood: Transaction = {
      id: 'txn-extra-food',
      date: '2026-03-22',
      type: TransactionType.Expense,
      amount: 300,
      category: 'Food',
      description: 'Extra groceries',
      incomeSource: null,
    }

    const result = service.getTransactionsByCategory(
      [...marchOnly, extraFood],
      'Food'
    )

    expect(result).toHaveLength(2)
  })

  it('is case-sensitive — "food" does not match "Food"', () => {
    const result = service.getTransactionsByCategory(marchOnly, 'food')

    expect(result).toHaveLength(0)
  })
})

// ─────────────────────────────────────────────
// getTransactionsByType
// ─────────────────────────────────────────────
describe('TransactionService.getTransactionsByType', () => {
  const marchOnly = transactions.filter(
    t => t.date >= marchBudget.startDate && t.date <= marchBudget.endDate
  )

  it('returns only income transactions when type is Income', () => {
    const result = service.getTransactionsByType(marchOnly, TransactionType.Income)

    expect(result.every(t => t.type === TransactionType.Income)).toBe(true)
  })

  it('returns only expense transactions when type is Expense', () => {
    const result = service.getTransactionsByType(marchOnly, TransactionType.Expense)

    expect(result.every(t => t.type === TransactionType.Expense)).toBe(true)
  })

  it('returns the correct count of income transactions in March', () => {
    const result = service.getTransactionsByType(marchOnly, TransactionType.Income)

    // txn-001 (HELB), txn-004 (SideHustle), txn-006 (Allowance) = 3
    expect(result).toHaveLength(3)
  })

  it('returns the correct count of expense transactions in March', () => {
    const result = service.getTransactionsByType(marchOnly, TransactionType.Expense)

    // txn-002 (Food), txn-003 (Transport), txn-005 (Rent) = 3
    expect(result).toHaveLength(3)
  })

  it('returns an empty array when no transactions match the type', () => {
    const incomeOnly = marchOnly.filter(t => t.type === TransactionType.Income)
    const result = service.getTransactionsByType(incomeOnly, TransactionType.Expense)

    expect(result).toEqual([])
  })
})

// ─────────────────────────────────────────────
// getTotalByType
// ─────────────────────────────────────────────
describe('TransactionService.getTotalByType', () => {
  const marchOnly = transactions.filter(
    t => t.date >= marchBudget.startDate && t.date <= marchBudget.endDate
  )

  it('returns the correct total for all income transactions', () => {
    const result = service.getTotalByType(marchOnly, TransactionType.Income)

    // txn-001 (18000) + txn-004 (2000) + txn-006 (1000) = 21000
    expect(result).toBe(21000)
  })

  it('returns the correct total for all expense transactions', () => {
    const result = service.getTotalByType(marchOnly, TransactionType.Expense)

    // txn-002 (4500) + txn-003 (1800) + txn-005 (5000) = 11300
    expect(result).toBe(11300)
  })

  it('returns zero when there are no transactions of the given type', () => {
    const incomeOnly = marchOnly.filter(t => t.type === TransactionType.Income)
    const result = service.getTotalByType(incomeOnly, TransactionType.Expense)

    expect(result).toBe(0)
  })

  it('returns zero for an empty transactions array', () => {
    expect(service.getTotalByType([], TransactionType.Income)).toBe(0)
  })

  it('does not include out-of-period transactions — caller is responsible for pre-filtering', () => {
    // This test documents the contract: getTotalByType does NOT filter by date.
    // The caller must pass in already-filtered transactions.
    const allExpenses = service.getTotalByType(transactions, TransactionType.Expense)

    // txn-002 + txn-003 + txn-005 + txn-007 + txn-008 = 4500+1800+5000+3000+500 = 14800
    expect(allExpenses).toBe(14800)
  })
})

// ─────────────────────────────────────────────
// getIncomeBreakdown
// ─────────────────────────────────────────────
describe('TransactionService.getIncomeBreakdown', () => {
  const marchOnly = transactions.filter(
    t => t.date >= marchBudget.startDate && t.date <= marchBudget.endDate
  )

  it('returns a breakdown with the correct total for HELB', () => {
    const breakdown = service.getIncomeBreakdown(marchOnly)

    expect(breakdown[IncomeSource.HELB]).toBe(18000)
  })

  it('returns a breakdown with the correct total for SideHustle', () => {
    const breakdown = service.getIncomeBreakdown(marchOnly)

    expect(breakdown[IncomeSource.SideHustle]).toBe(2000)
  })

  it('returns a breakdown with the correct total for Allowance', () => {
    const breakdown = service.getIncomeBreakdown(marchOnly)

    expect(breakdown[IncomeSource.Allowance]).toBe(1000)
  })

  it('does not include a key for an income source with no transactions', () => {
    const breakdown = service.getIncomeBreakdown(marchOnly)

    // IncomeSource.Other has no transactions in March
    expect(breakdown[IncomeSource.Other]).toBeUndefined()
  })

  it('aggregates multiple transactions from the same income source', () => {
    const secondHELB: Transaction = {
      id: 'txn-helb-2',
      date: '2026-03-15',
      type: TransactionType.Income,
      amount: 5000,
      category: null,
      description: 'HELB top-up',
      incomeSource: IncomeSource.HELB,
    }

    const breakdown = service.getIncomeBreakdown([...marchOnly, secondHELB])

    expect(breakdown[IncomeSource.HELB]).toBe(23000) // 18000 + 5000
  })

  it('excludes expense transactions from the breakdown', () => {
    const breakdown = service.getIncomeBreakdown(marchOnly)

    // Expenses have no incomeSource — they must not appear under any key
    const totalBreakdown = Object.values(breakdown).reduce((a, b) => a + b, 0)
    expect(totalBreakdown).toBe(21000) // only income totals
  })

  it('returns an empty object when there are no income transactions', () => {
    const expensesOnly = marchOnly.filter(t => t.type === TransactionType.Expense)
    const breakdown = service.getIncomeBreakdown(expensesOnly)

    expect(breakdown).toEqual({})
  })

  it('returns an empty object for an empty transactions array', () => {
    expect(service.getIncomeBreakdown([])).toEqual({})
  })
})