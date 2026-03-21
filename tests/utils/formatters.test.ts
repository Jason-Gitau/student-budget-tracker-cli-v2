// tests/utils/formatters.test.ts
import { describe, it, expect } from 'vitest'
import {
  formatCurrency,
  formatPercentage,
  formatPeriodLabel,
  formatRemainingAmount,
} from '../../src/utils/formatters'
import { PeriodType } from '../../src/types/index'

// ─────────────────────────────────────────────
// formatCurrency
// ─────────────────────────────────────────────
describe('formatCurrency', () => {
  it('formats a whole number with two decimal places', () => {
    expect(formatCurrency(15000, 'KES')).toBe('KES 15,000.00')
  })

  it('formats a decimal amount correctly', () => {
    expect(formatCurrency(1500.5, 'KES')).toBe('KES 1,500.50')
  })

  it('formats zero correctly', () => {
    expect(formatCurrency(0, 'KES')).toBe('KES 0.00')
  })

  it('formats a small amount under 1000 with no comma', () => {
    expect(formatCurrency(200, 'KES')).toBe('KES 200.00')
  })

  it('formats a large amount with comma separators', () => {
    expect(formatCurrency(1000000, 'KES')).toBe('KES 1,000,000.00')
  })

  it('works with a different currency code', () => {
    expect(formatCurrency(50, 'USD')).toBe('USD 50.00')
  })

  it('rounds a value with more than two decimal places', () => {
    expect(formatCurrency(100.999, 'KES')).toBe('KES 101.00')
  })
})

// ─────────────────────────────────────────────
// formatPercentage
// ─────────────────────────────────────────────
describe('formatPercentage', () => {
  it('formats a whole percentage correctly', () => {
    expect(formatPercentage(80)).toBe('80.0%')
  })

  it('formats a decimal percentage to one decimal place', () => {
    expect(formatPercentage(85.5)).toBe('85.5%')
  })

  it('formats zero percent correctly', () => {
    expect(formatPercentage(0)).toBe('0.0%')
  })

  it('formats 100 percent correctly', () => {
    expect(formatPercentage(100)).toBe('100.0%')
  })

  it('formats over 100 percent (overspent scenario) correctly', () => {
    expect(formatPercentage(120)).toBe('120.0%')
  })

  it('truncates to one decimal place without rounding up to 100', () => {
    expect(formatPercentage(99.94)).toBe('99.9%')
  })
})

// ─────────────────────────────────────────────
// formatPeriodLabel
// ─────────────────────────────────────────────
describe('formatPeriodLabel', () => {
  // Monthly
  it('formats a monthly period ID in the middle of the year', () => {
    expect(formatPeriodLabel('2026-03', PeriodType.Monthly)).toBe('March 2026')
  })

  it('formats a monthly period ID for January', () => {
    expect(formatPeriodLabel('2026-01', PeriodType.Monthly)).toBe('January 2026')
  })

  it('formats a monthly period ID for December', () => {
    expect(formatPeriodLabel('2026-12', PeriodType.Monthly)).toBe('December 2026')
  })

  it('formats a monthly period ID for a double-digit mid-year month', () => {
    expect(formatPeriodLabel('2026-11', PeriodType.Monthly)).toBe('November 2026')
  })

  // Semester
  it('formats a semester 1 period ID correctly', () => {
    expect(formatPeriodLabel('2026-S1', PeriodType.Semester)).toBe('Semester 1, 2026')
  })

  it('formats a semester 2 period ID correctly', () => {
    expect(formatPeriodLabel('2026-S2', PeriodType.Semester)).toBe('Semester 2, 2026')
  })

  it('formats a semester period from a different year', () => {
    expect(formatPeriodLabel('2025-S2', PeriodType.Semester)).toBe('Semester 2, 2025')
  })
})

// ─────────────────────────────────────────────
// formatRemainingAmount
// ─────────────────────────────────────────────
describe('formatRemainingAmount', () => {
  it('shows "remaining" label for a positive remaining amount', () => {
    expect(formatRemainingAmount(5000, 'KES')).toBe('KES 5,000.00 remaining')
  })

  it('shows "overspent" label for a negative remaining amount', () => {
    expect(formatRemainingAmount(-500, 'KES')).toBe('KES 500.00 overspent')
  })

  it('shows "remaining" with zero — exactly on budget', () => {
    expect(formatRemainingAmount(0, 'KES')).toBe('KES 0.00 remaining')
  })

  it('formats a large remaining amount with comma separators', () => {
    expect(formatRemainingAmount(12000, 'KES')).toBe('KES 12,000.00 remaining')
  })

  it('formats the overspent amount as positive (strips the negative sign)', () => {
    expect(formatRemainingAmount(-1500.5, 'KES')).toBe('KES 1,500.50 overspent')
  })

  it('works with a different currency for remaining', () => {
    expect(formatRemainingAmount(200, 'USD')).toBe('USD 200.00 remaining')
  })
})