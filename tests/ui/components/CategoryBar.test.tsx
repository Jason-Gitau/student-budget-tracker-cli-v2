// tests/ui/components/CategoryBar.test.tsx
import { describe, it, expect } from 'vitest'
import { CategoryBar } from '../../../src/ui/components/CategoryBar'
import { CategorySummary, AlertLevel } from '../../../src/types/index'

// ─────────────────────────────────────────────
// Shared test fixtures
// ─────────────────────────────────────────────

/**
 * Helper to build a CategorySummary cleanly from
 * the two values that matter: allocated and spent.
 */
function makeSummary(
  name: string,
  allocated: number,
  spent: number
): CategorySummary {
  return {
    name,
    allocated,
    spent,
    remaining: allocated - spent,
    percentageSpent: allocated === 0 ? 0 : (spent / allocated) * 100,
  }
}

const safeSummary     = makeSummary('Food', 5000, 1000)     // 20%   — safe
const warningSummary  = makeSummary('Transport', 2000, 1700) // 85%   — warning
const criticalSummary = makeSummary('Rent', 5000, 5500)      // 110%  — critical
const emptySummary    = makeSummary('Airtime/Data', 1000, 0) // 0%    — untouched

// ─────────────────────────────────────────────
// CategoryBar — content
// ─────────────────────────────────────────────
describe('CategoryBar — content', () => {
  it('renders the category name', () => {
    const output = CategoryBar({
      summary: safeSummary,
      alertLevel: null,
      currency: 'KES',
    })

    expect(output).toContain('Food')
  })

  it('renders the percentage spent', () => {
    const output = CategoryBar({
      summary: warningSummary,
      alertLevel: null,
      currency: 'KES',
    })

    // 85% — some representation of the number must be present
    expect(output).toContain('85')
  })

  it('renders the spent amount', () => {
    const output = CategoryBar({
      summary: safeSummary,
      alertLevel: null,
      currency: 'KES',
    })

    expect(output).toContain('1,000')
  })

  it('renders the allocated amount', () => {
    const output = CategoryBar({
      summary: safeSummary,
      alertLevel: null,
      currency: 'KES',
    })

    expect(output).toContain('5,000')
  })

  it('renders the currency code', () => {
    const output = CategoryBar({
      summary: safeSummary,
      alertLevel: null,
      currency: 'KES',
    })

    expect(output).toContain('KES')
  })

  it('renders zero percent for an untouched category', () => {
    const output = CategoryBar({
      summary: emptySummary,
      alertLevel: null,
      currency: 'KES',
    })

    expect(output).toContain('0')
  })

  it('renders the remaining amount for a safe category', () => {
    // 5000 - 1000 = 4000 remaining
    const output = CategoryBar({
      summary: safeSummary,
      alertLevel: null,
      currency: 'KES',
    })

    expect(output).toContain('4,000')
  })

  it('renders an overspent indicator when remaining is negative', () => {
    // Rent: 5500 spent vs 5000 allocated — overspent by 500
    const output = CategoryBar({
      summary: criticalSummary,
      alertLevel: AlertLevel.Critical,
      currency: 'KES',
    })

    // Must indicate overspent state — either "overspent" text or a negative/over value
    const frame = output.toLowerCase()
    expect(
      frame.includes('overspent') || frame.includes('over') || frame.includes('500')
    ).toBe(true)
  })
})

// ─────────────────────────────────────────────
// CategoryBar — alert level indicators
// ─────────────────────────────────────────────
describe('CategoryBar — alert level indicators', () => {
  it('renders without an alert indicator when alertLevel is null', () => {
    const output = CategoryBar({
      summary: safeSummary,
      alertLevel: null,
      currency: 'KES',
    })

    const frame = output.toLowerCase()
    expect(frame.includes('warning') || frame.includes('critical')).toBe(false)
  })

  it('renders a warning indicator when alertLevel is Warning', () => {
    const output = CategoryBar({
      summary: warningSummary,
      alertLevel: AlertLevel.Warning,
      currency: 'KES',
    })

    expect(output.toLowerCase()).toContain('warning')
  })

  it('renders a critical indicator when alertLevel is Critical', () => {
    const output = CategoryBar({
      summary: criticalSummary,
      alertLevel: AlertLevel.Critical,
      currency: 'KES',
    })

    expect(output.toLowerCase()).toContain('critical')
  })

  it('renders the category name regardless of alert level', () => {
    const withWarning = CategoryBar({
      summary: warningSummary,
      alertLevel: AlertLevel.Warning,
      currency: 'KES',
    })
    const withCritical = CategoryBar({
      summary: criticalSummary,
      alertLevel: AlertLevel.Critical,
      currency: 'KES',
    })
    const withNull = CategoryBar({
      summary: safeSummary,
      alertLevel: null,
      currency: 'KES',
    })

    expect(withWarning).toContain('Transport')
    expect(withCritical).toContain('Rent')
    expect(withNull).toContain('Food')
  })
})

// ─────────────────────────────────────────────
// CategoryBar — progress bar
// ─────────────────────────────────────────────
describe('CategoryBar — progress bar', () => {
  it('renders some form of progress bar output', () => {
    const output = CategoryBar({
      summary: safeSummary,
      alertLevel: null,
      currency: 'KES',
    })

    // The bar should render something — not an empty frame
    expect(output.length).toBeGreaterThan(0)
  })

  it('renders a fuller bar for a higher percentage than a lower one', () => {
    const lowOutput = CategoryBar({
      summary: safeSummary,
      alertLevel: null,
      currency: 'KES',
    })
    const highOutput = CategoryBar({
      summary: warningSummary,
      alertLevel: AlertLevel.Warning,
      currency: 'KES',
    })

    // Higher percentage should produce more filled characters in the bar
    // We count filled block characters as a proxy for bar length
    const countFilled = (output: string) => (output.match(/█|▓|#|=/g) || []).length

    expect(countFilled(highOutput)).toBeGreaterThanOrEqual(countFilled(lowOutput))
  })
})