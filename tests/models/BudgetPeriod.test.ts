// tests/models/BudgetPeriod.test.ts
import { describe, it, expect } from 'vitest'
import {
  validateBudgetPeriod,
  isBudgetPeriodActive,
} from '../../src/models/BudgetPeriod'
import { BudgetPeriod, PeriodType } from '../../src/types/index'

// ─────────────────────────────────────────────
// Shared test fixtures
// ─────────────────────────────────────────────

const validMonthlyPeriod: BudgetPeriod = {
  id: '2026-03',
  periodType: PeriodType.Monthly,
  startDate: '2026-03-01',
  endDate: '2026-03-31',
  totalAllocated: 15000,
  categories: [
    { name: 'Food', allocated: 8000 },
    { name: 'Transport', allocated: 7000 },
  ],
}

const validSemesterPeriod: BudgetPeriod = {
  id: '2026-S1',
  periodType: PeriodType.Semester,
  startDate: '2026-01-01',
  endDate: '2026-06-30',
  totalAllocated: 80000,
  categories: [
    { name: 'Food', allocated: 40000 },
    { name: 'Rent', allocated: 40000 },
  ],
}

// ─────────────────────────────────────────────
// validateBudgetPeriod
// ─────────────────────────────────────────────
describe('validateBudgetPeriod', () => {
  // ── Happy paths ──

  it('does not throw for a valid monthly budget period', () => {
    expect(() => validateBudgetPeriod(validMonthlyPeriod)).not.toThrow()
  })

  it('does not throw for a valid semester budget period', () => {
    expect(() => validateBudgetPeriod(validSemesterPeriod)).not.toThrow()
  })

  // ── id ──

  it('throws when id is an empty string', () => {
    const period = { ...validMonthlyPeriod, id: '' }
    expect(() => validateBudgetPeriod(period)).toThrow('Budget period id cannot be empty')
  })

  // ── totalAllocated ──

  it('throws when totalAllocated is zero', () => {
    const period = { ...validMonthlyPeriod, totalAllocated: 0 }
    expect(() => validateBudgetPeriod(period)).toThrow(
      'Total allocated budget must be greater than zero'
    )
  })

  it('throws when totalAllocated is negative', () => {
    const period = { ...validMonthlyPeriod, totalAllocated: -5000 }
    expect(() => validateBudgetPeriod(period)).toThrow(
      'Total allocated budget must be greater than zero'
    )
  })

  // ── categories ──

  it('throws when categories array is empty', () => {
    const period = { ...validMonthlyPeriod, categories: [] }
    expect(() => validateBudgetPeriod(period)).toThrow(
      'At least one category is required'
    )
  })

  it('throws when category allocations exceed totalAllocated', () => {
    const period = {
      ...validMonthlyPeriod,
      totalAllocated: 10000,
      categories: [
        { name: 'Food', allocated: 8000 },
        { name: 'Transport', allocated: 5000 }, // 13000 > 10000
      ],
    }

    expect(() => validateBudgetPeriod(period)).toThrow(
      'Category allocations exceed total budget'
    )
  })

  it('does not throw when category allocations exactly equal totalAllocated', () => {
    const period = {
      ...validMonthlyPeriod,
      totalAllocated: 10000,
      categories: [
        { name: 'Food', allocated: 6000 },
        { name: 'Transport', allocated: 4000 },
      ],
    }

    expect(() => validateBudgetPeriod(period)).not.toThrow()
  })

  it('throws when any category has a zero allocated amount', () => {
    const period = {
      ...validMonthlyPeriod,
      categories: [
        { name: 'Food', allocated: 15000 },
        { name: 'Transport', allocated: 0 },
      ],
    }

    expect(() => validateBudgetPeriod(period)).toThrow(
      'Allocated amount must be greater than zero'
    )
  })

  it('throws when any category has an empty name', () => {
    const period = {
      ...validMonthlyPeriod,
      categories: [
        { name: '', allocated: 15000 },
      ],
    }

    expect(() => validateBudgetPeriod(period)).toThrow(
      'Category name cannot be empty'
    )
  })

  it('throws when duplicate category names exist', () => {
    const period = {
      ...validMonthlyPeriod,
      totalAllocated: 15000,
      categories: [
        { name: 'Food', allocated: 7500 },
        { name: 'Food', allocated: 7500 }, // duplicate
      ],
    }

    expect(() => validateBudgetPeriod(period)).toThrow(
      'Duplicate category names are not allowed'
    )
  })

  // ── dates ──

  it('throws when startDate is after endDate', () => {
    const period = {
      ...validMonthlyPeriod,
      startDate: '2026-03-31',
      endDate: '2026-03-01',
    }

    expect(() => validateBudgetPeriod(period)).toThrow(
      'Start date must be before end date'
    )
  })

  it('throws when startDate equals endDate', () => {
    const period = {
      ...validMonthlyPeriod,
      startDate: '2026-03-01',
      endDate: '2026-03-01',
    }

    expect(() => validateBudgetPeriod(period)).toThrow(
      'Start date must be before end date'
    )
  })

  it('throws when startDate is an empty string', () => {
    const period = { ...validMonthlyPeriod, startDate: '' }
    expect(() => validateBudgetPeriod(period)).toThrow('Start date cannot be empty')
  })

  it('throws when endDate is an empty string', () => {
    const period = { ...validMonthlyPeriod, endDate: '' }
    expect(() => validateBudgetPeriod(period)).toThrow('End date cannot be empty')
  })
})

// ─────────────────────────────────────────────
// isBudgetPeriodActive
// ─────────────────────────────────────────────
describe('isBudgetPeriodActive', () => {
  it('returns true when date falls strictly within the period', () => {
    expect(isBudgetPeriodActive(validMonthlyPeriod, '2026-03-15')).toBe(true)
  })

  it('returns true when date is exactly on the startDate', () => {
    expect(isBudgetPeriodActive(validMonthlyPeriod, '2026-03-01')).toBe(true)
  })

  it('returns true when date is exactly on the endDate', () => {
    expect(isBudgetPeriodActive(validMonthlyPeriod, '2026-03-31')).toBe(true)
  })

  it('returns false when date is before the startDate', () => {
    expect(isBudgetPeriodActive(validMonthlyPeriod, '2026-02-28')).toBe(false)
  })

  it('returns false when date is after the endDate', () => {
    expect(isBudgetPeriodActive(validMonthlyPeriod, '2026-04-01')).toBe(false)
  })

  it('returns true for a date within a semester period', () => {
    expect(isBudgetPeriodActive(validSemesterPeriod, '2026-04-15')).toBe(true)
  })

  it('returns false for a date outside a semester period', () => {
    expect(isBudgetPeriodActive(validSemesterPeriod, '2026-07-01')).toBe(false)
  })
})