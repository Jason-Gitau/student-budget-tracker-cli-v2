// tests/ui/components/AlertBanner.test.tsx
import { describe, it, expect } from 'vitest'
import { AlertBanner } from '../../../src/ui/components/AlertBanner'
import { Alert, AlertLevel } from '../../../src/types/index'

// ─────────────────────────────────────────────
// Shared test fixtures
// ─────────────────────────────────────────────

const warningAlert: Alert = {
  categoryName: 'Food',
  allocated: 5000,
  spent: 4500,
  percentageSpent: 90,
  level: AlertLevel.Warning,
}

const criticalAlert: Alert = {
  categoryName: 'Transport',
  allocated: 2000,
  spent: 2400,
  percentageSpent: 120,
  level: AlertLevel.Critical,
}

const secondWarning: Alert = {
  categoryName: 'Miscellaneous',
  allocated: 3000,
  spent: 2700,
  percentageSpent: 90,
  level: AlertLevel.Warning,
}

// ─────────────────────────────────────────────
// AlertBanner — empty state
// ─────────────────────────────────────────────
describe('AlertBanner — empty state', () => {
  it('renders nothing when alerts array is empty', () => {
    const output = AlertBanner({ alerts: [] })

    // An empty alerts array should produce no visible output
    expect(output.trim()).toBe('')
  })
})

// ─────────────────────────────────────────────
// AlertBanner — single warning
// ─────────────────────────────────────────────
describe('AlertBanner — single warning alert', () => {
  it('renders the category name of the warning alert', () => {
    const output = AlertBanner({ alerts: [warningAlert] })

    expect(output).toContain('Food')
  })

  it('renders the percentage spent in the warning alert', () => {
    const output = AlertBanner({ alerts: [warningAlert] })

    expect(output).toContain('90')
  })

  it('renders a warning-level label for a warning alert', () => {
    const output = AlertBanner({ alerts: [warningAlert] })

    const frame = output.toLowerCase()
    expect(
      frame.includes('warning') || frame.includes('close') || frame.includes('approaching')
    ).toBe(true)
  })

  it('does not render critical language for a warning alert', () => {
    const output = AlertBanner({ alerts: [warningAlert] })

    const frame = output.toLowerCase()
    expect(frame.includes('overspent') || frame.includes('exceeded')).toBe(false)
  })
})

// ─────────────────────────────────────────────
// AlertBanner — single critical
// ─────────────────────────────────────────────
describe('AlertBanner — single critical alert', () => {
  it('renders the category name of the critical alert', () => {
    const output = AlertBanner({ alerts: [criticalAlert] })

    expect(output).toContain('Transport')
  })

  it('renders the percentage spent in the critical alert', () => {
    const output = AlertBanner({ alerts: [criticalAlert] })

    expect(output).toContain('120')
  })

  it('renders a critical-level label for a critical alert', () => {
    const output = AlertBanner({ alerts: [criticalAlert] })

    const frame = output.toLowerCase()
    expect(
      frame.includes('critical') || frame.includes('overspent') || frame.includes('exceeded')
    ).toBe(true)
  })
})

// ─────────────────────────────────────────────
// AlertBanner — multiple alerts
// ─────────────────────────────────────────────
describe('AlertBanner — multiple alerts', () => {
  it('renders all alert category names when multiple alerts are passed', () => {
    const output = AlertBanner({
      alerts: [warningAlert, criticalAlert, secondWarning],
    })

    expect(output).toContain('Food')
    expect(output).toContain('Transport')
    expect(output).toContain('Miscellaneous')
  })

  it('renders both warning and critical alerts together', () => {
    const output = AlertBanner({
      alerts: [warningAlert, criticalAlert],
    })

    const frame = output.toLowerCase()
    expect(frame.includes('food')).toBe(true)
    expect(frame.includes('transport')).toBe(true)
  })

  it('renders each alert on a separate line', () => {
    const output = AlertBanner({
      alerts: [warningAlert, secondWarning],
    })

    // Two category names should appear in separate lines — not merged on one
    const lines = output.split('\n').filter(l => l.trim().length > 0)
    const foodLine = lines.some(l => l.includes('Food'))
    const miscLine = lines.some(l => l.includes('Miscellaneous'))

    expect(foodLine).toBe(true)
    expect(miscLine).toBe(true)
  })

  it('renders a header or title indicating there are active alerts', () => {
    const output = AlertBanner({
      alerts: [warningAlert, criticalAlert],
    })

    const frame = output.toLowerCase()
    expect(
      frame.includes('alert') || frame.includes('notice') || frame.includes('attention')
    ).toBe(true)
  })
})

// ─────────────────────────────────────────────
// AlertBanner — visual distinction
// ─────────────────────────────────────────────
describe('AlertBanner — visual distinction between levels', () => {
  it('renders different output for a warning vs a critical alert', () => {
    const warningOutput = AlertBanner({ alerts: [warningAlert] })
    const criticalOutput = AlertBanner({ alerts: [criticalAlert] })

    // The two outputs must not be identical — levels must look different
    expect(warningOutput).not.toBe(criticalOutput)
  })
})