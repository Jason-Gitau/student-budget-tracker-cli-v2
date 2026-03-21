// tests/models/Transaction.test.ts
import { describe, it, expect } from 'vitest'
import {
  validateTransaction,
  isExpense,
  isIncome,
} from '../../src/models/Transaction'
import {
  Transaction,
  TransactionType,
  IncomeSource,
} from '../../src/types/index'

// ─────────────────────────────────────────────
// Shared test fixtures
// ─────────────────────────────────────────────

const validExpense: Transaction = {
  id: 'txn-001',
  date: '2026-03-10',
  type: TransactionType.Expense,
  amount: 150,
  category: 'Food',
  description: 'Lunch at caf',
  incomeSource: null,
}

const validIncome: Transaction = {
  id: 'txn-002',
  date: '2026-03-01',
  type: TransactionType.Income,
  amount: 18000,
  category: null,
  description: 'HELB disbursement',
  incomeSource: IncomeSource.HELB,
}

// ─────────────────────────────────────────────
// validateTransaction
// ─────────────────────────────────────────────
describe('validateTransaction', () => {
  // ── Happy paths ──

  it('does not throw for a valid expense transaction', () => {
    expect(() => validateTransaction(validExpense)).not.toThrow()
  })

  it('does not throw for a valid income transaction', () => {
    expect(() => validateTransaction(validIncome)).not.toThrow()
  })

  // ── id ──

  it('throws when id is an empty string', () => {
    const txn = { ...validExpense, id: '' }
    expect(() => validateTransaction(txn)).toThrow('Transaction id cannot be empty')
  })

  // ── amount ──

  it('throws when amount is zero', () => {
    const txn = { ...validExpense, amount: 0 }
    expect(() => validateTransaction(txn)).toThrow(
      'Amount must be greater than zero'
    )
  })

  it('throws when amount is negative', () => {
    const txn = { ...validExpense, amount: -200 }
    expect(() => validateTransaction(txn)).toThrow(
      'Amount must be greater than zero'
    )
  })

  // ── date ──

  it('throws when date is an empty string', () => {
    const txn = { ...validExpense, date: '' }
    expect(() => validateTransaction(txn)).toThrow('Date cannot be empty')
  })

  // ── description ──

  it('throws when description is an empty string', () => {
    const txn = { ...validExpense, description: '' }
    expect(() => validateTransaction(txn)).toThrow('Description cannot be empty')
  })

  it('throws when description is only whitespace', () => {
    const txn = { ...validExpense, description: '   ' }
    expect(() => validateTransaction(txn)).toThrow('Description cannot be empty')
  })

  // ── expense-specific rules ──

  it('throws when an expense has no category', () => {
    const txn = { ...validExpense, category: null }
    expect(() => validateTransaction(txn)).toThrow(
      'Expense transactions must have a category'
    )
  })

  it('throws when an expense has an incomeSource set', () => {
    const txn = { ...validExpense, incomeSource: IncomeSource.HELB }
    expect(() => validateTransaction(txn)).toThrow(
      'Expense transactions must not have an income source'
    )
  })

  it('does not throw when an expense has a valid category and null incomeSource', () => {
    expect(() => validateTransaction(validExpense)).not.toThrow()
  })

  // ── income-specific rules ──

  it('throws when an income transaction has no incomeSource', () => {
    const txn = { ...validIncome, incomeSource: null }
    expect(() => validateTransaction(txn)).toThrow(
      'Income transactions must have an income source'
    )
  })

  it('throws when an income transaction has a category set', () => {
    const txn = { ...validIncome, category: 'Food' }
    expect(() => validateTransaction(txn)).toThrow(
      'Income transactions must not have a category'
    )
  })

  it('does not throw when an income transaction has a valid incomeSource and null category', () => {
    expect(() => validateTransaction(validIncome)).not.toThrow()
  })

  it('accepts all valid IncomeSource values on an income transaction', () => {
    Object.values(IncomeSource).forEach(source => {
      const txn = { ...validIncome, incomeSource: source }
      expect(() => validateTransaction(txn)).not.toThrow()
    })
  })
})

// ─────────────────────────────────────────────
// isExpense
// ─────────────────────────────────────────────
describe('isExpense', () => {
  it('returns true for an expense transaction', () => {
    expect(isExpense(validExpense)).toBe(true)
  })

  it('returns false for an income transaction', () => {
    expect(isExpense(validIncome)).toBe(false)
  })
})

// ─────────────────────────────────────────────
// isIncome
// ─────────────────────────────────────────────
describe('isIncome', () => {
  it('returns true for an income transaction', () => {
    expect(isIncome(validIncome)).toBe(true)
  })

  it('returns false for an expense transaction', () => {
    expect(isIncome(validExpense)).toBe(false)
  })
})