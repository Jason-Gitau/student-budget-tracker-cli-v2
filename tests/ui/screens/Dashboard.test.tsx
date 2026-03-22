// tests/ui/screens/Dashboard.test.tsx
import { describe, it, expect } from 'vitest'
import { Dashboard } from '../../../src/ui/screens/Dashboard'
import {
  PeriodSummary,
  BudgetPeriod,
  PeriodType,
  AlertLevel,
} from '../../../src/types/index'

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

const cleanSummary: PeriodSummary = {
  period: marchBudget,
  totalIncome: 20000,
  totalExpenses: 8000,
  netBalance: 12000,
  categories: [
    {
      name: 'Food',
      allocated: 5000,
      spent: 1000,
      remaining: 4000,
      percentageSpent: 20,
    },
    {
      name: 'Transport',
      allocated: 2000,
      spent: 500,
      remaining: 1500,
      percentageSpent: 25,
    },
    {
      name: 'Rent',
      allocated: 5000,
      spent: 5000,
      remaining: 0,
      percentageSpent: 100,
    },
    {
      name: 'Miscellaneous',
      allocated: 3000,
      spent: 1500,
      remaining: 1500,
      percentageSpent: 50,
    },
  ],
  alerts: [],
}

const alertSummary: PeriodSummary = {
  ...cleanSummary,
  categories: [
    {
      name: 'Food',
      allocated: 5000,
      spent: 4500,
      remaining: 500,
      percentageSpent: 90,
    },
    {
      name: 'Transport',
      allocated: 2000,
      spent: 2400,
      remaining: -400,
      percentageSpent: 120,
    },
    {
      name: 'Rent',
      allocated: 5000,
      spent: 3000,
      remaining: 2000,
      percentageSpent: 60,
    },
    {
      name: 'Miscellaneous',
      allocated: 3000,
      spent: 500,
      remaining: 2500,
      percentageSpent: 16,
    },
  ],
  totalExpenses: 10400,
  netBalance: 9600,
  alerts: [
    {
      categoryName: 'Food',
      allocated: 5000,
      spent: 4500,
      percentageSpent: 90,
      level: AlertLevel.Warning,
    },
    {
      categoryName: 'Transport',
      allocated: 2000,
      spent: 2400,
      percentageSpent: 120,
      level: AlertLevel.Critical,
    },
  ],
}

const negativeSummary: PeriodSummary = {
  ...cleanSummary,
  totalIncome: 5000,
  totalExpenses: 8000,
  netBalance: -3000,
}

// ─────────────────────────────────────────────
// Dashboard — period heading
// ─────────────────────────────────────────────
describe('Dashboard — period heading', () => {
  it('renders the period label as the screen heading', () => {
    const output = Dashboard({
      summary: cleanSummary,
      currency: 'KES',
      alertThreshold: 80,
    })

    // March 2026 is the formatted label for period id "2026-03"
    expect(output).toContain('March 2026')
  })

  it('renders the period type alongside the heading', () => {
    const output = Dashboard({
      summary: cleanSummary,
      currency: 'KES',
      alertThreshold: 80,
    })

    const frame = output.toLowerCase()
    expect(frame.includes('monthly') || frame.includes('march')).toBe(true)
  })
})

// ─────────────────────────────────────────────
// Dashboard — financial summary
// ─────────────────────────────────────────────
describe('Dashboard — financial summary', () => {
  it('renders the total income', () => {
    const output = Dashboard({
      summary: cleanSummary,
      currency: 'KES',
      alertThreshold: 80,
    })

    expect(output).toContain('20,000')
  })

  it('renders the total expenses', () => {
    const output = Dashboard({
      summary: cleanSummary,
      currency: 'KES',
      alertThreshold: 80,
    })

    expect(output).toContain('8,000')
  })

  it('renders the net balance', () => {
    const output = Dashboard({
      summary: cleanSummary,
      currency: 'KES',
      alertThreshold: 80,
    })

    expect(output).toContain('12,000')
  })

  it('renders the currency code alongside financial figures', () => {
    const output = Dashboard({
      summary: cleanSummary,
      currency: 'KES',
      alertThreshold: 80,
    })

    expect(output).toContain('KES')
  })

  it('renders a negative net balance when expenses exceed income', () => {
    const output = Dashboard({
      summary: negativeSummary,
      currency: 'KES',
      alertThreshold: 80,
    })

    // Should indicate the deficit — either with a minus sign or "deficit" label
    const frame = output
    expect(
      frame.includes('-') || frame.toLowerCase().includes('deficit')
    ).toBe(true)
  })

  it('renders income and expenses as distinct labelled items', () => {
    const output = Dashboard({
      summary: cleanSummary,
      currency: 'KES',
      alertThreshold: 80,
    })

    const frame = output.toLowerCase()
    expect(frame.includes('income')).toBe(true)
    expect(frame.includes('expense') || frame.includes('spent')).toBe(true)
  })
})

// ─────────────────────────────────────────────
// Dashboard — category bars
// ─────────────────────────────────────────────
describe('Dashboard — category bars', () => {
  it('renders all category names', () => {
    const output = Dashboard({
      summary: cleanSummary,
      currency: 'KES',
      alertThreshold: 80,
    })

    expect(output).toContain('Food')
    expect(output).toContain('Transport')
    expect(output).toContain('Rent')
    expect(output).toContain('Miscellaneous')
  })

  it('renders a category bar for each category in the summary', () => {
    const output = Dashboard({
      summary: cleanSummary,
      currency: 'KES',
      alertThreshold: 80,
    })

    // Every category name from the summary must appear in the output
    cleanSummary.categories.forEach(cat => {
      expect(output).toContain(cat.name)
    })
  })

  it('renders the spent amount for a category', () => {
    const output = Dashboard({
      summary: cleanSummary,
      currency: 'KES',
      alertThreshold: 80,
    })

    // Food spent = 1000
    expect(output).toContain('1,000')
  })

  it('renders the allocated amount for a category', () => {
    const output = Dashboard({
      summary: cleanSummary,
      currency: 'KES',
      alertThreshold: 80,
    })

    // Food allocated = 5000
    expect(output).toContain('5,000')
  })
})

// ─────────────────────────────────────────────
// Dashboard — alerts panel
// ─────────────────────────────────────────────
describe('Dashboard — alerts panel', () => {
  it('does not render an alert panel when there are no alerts', () => {
    const output = Dashboard({
      summary: cleanSummary,
      currency: 'KES',
      alertThreshold: 80,
    })

    const frame = output.toLowerCase()
    // cleanSummary has zero alerts — no alert panel should appear
    expect(frame.includes('alert')).toBe(false)
  })

  it('renders the alert panel when there are active alerts', () => {
    const output = Dashboard({
      summary: alertSummary,
      currency: 'KES',
      alertThreshold: 80,
    })

    const frame = output.toLowerCase()
    expect(
      frame.includes('alert') || frame.includes('warning') || frame.includes('critical')
    ).toBe(true)
  })

  it('renders the alerted category names in the alert panel', () => {
    const output = Dashboard({
      summary: alertSummary,
      currency: 'KES',
      alertThreshold: 80,
    })

    expect(output).toContain('Food')
    expect(output).toContain('Transport')
  })

  it('renders a critical indicator for the overspent Transport category', () => {
    const output = Dashboard({
      summary: alertSummary,
      currency: 'KES',
      alertThreshold: 80,
    })

    const frame = output.toLowerCase()
    expect(
      frame.includes('critical') || frame.includes('overspent') || frame.includes('exceeded')
    ).toBe(true)
  })

  it('renders a warning indicator for the Food category at 90%', () => {
    const output = Dashboard({
      summary: alertSummary,
      currency: 'KES',
      alertThreshold: 80,
    })

    const frame = output.toLowerCase()
    expect(
      frame.includes('warning') || frame.includes('close') || frame.includes('approaching')
    ).toBe(true)
  })
})

// ─────────────────────────────────────────────
// Dashboard — empty state
// ─────────────────────────────────────────────
describe('Dashboard — empty state', () => {
  it('renders the period label even when there are no transactions', () => {
    const emptySummary: PeriodSummary = {
      period: marchBudget,
      totalIncome: 0,
      totalExpenses: 0,
      netBalance: 0,
      categories: marchBudget.categories.map(c => ({
        name: c.name,
        allocated: c.allocated,
        spent: 0,
        remaining: c.allocated,
        percentageSpent: 0,
      })),
      alerts: [],
    }

    const output = Dashboard({
      summary: emptySummary,
      currency: 'KES',
      alertThreshold: 80,
    })

    expect(output).toContain('March 2026')
  })

  it('renders zero values for income, expenses, and balance when no transactions', () => {
    const emptySummary: PeriodSummary = {
      period: marchBudget,
      totalIncome: 0,
      totalExpenses: 0,
      netBalance: 0,
      categories: marchBudget.categories.map(c => ({
        name: c.name,
        allocated: c.allocated,
        spent: 0,
        remaining: c.allocated,
        percentageSpent: 0,
      })),
      alerts: [],
    }

    const output = Dashboard({
      summary: emptySummary,
      currency: 'KES',
      alertThreshold: 80,
    })

    expect(output).toContain('0.00')
  })
})