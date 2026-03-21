// tests/services/AlertService.test.ts
import { describe, it, expect } from 'vitest'
import { AlertService } from '../../src/services/AlertService'
import { CategorySummary, Alert, AlertLevel } from '../../src/types/index'

// ─────────────────────────────────────────────
// Shared test fixtures
// ─────────────────────────────────────────────

/**
 * Helper to build a CategorySummary cleanly.
 * allocated and spent are the only inputs — remaining and
 * percentageSpent are always derived from them.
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

// A set of category summaries covering every alert state
const belowThreshold = makeSummary('Airtime/Data', 1000, 500)   // 50%  — safe
const atThreshold    = makeSummary('Transport', 2000, 1600)      // 80%  — exactly at threshold
const aboveThreshold = makeSummary('Food', 5000, 4500)           // 90%  — warning
const atOneHundred   = makeSummary('Rent', 5000, 5000)           // 100% — critical
const overspent      = makeSummary('Miscellaneous', 2000, 2500)  // 125% — critical

const service = new AlertService()

// ─────────────────────────────────────────────
// evaluateAlerts
// ─────────────────────────────────────────────
describe('AlertService.evaluateAlerts', () => {
  it('returns an empty array when all categories are below the threshold', () => {
    const summaries = [belowThreshold]
    expect(service.evaluateAlerts(summaries, 80)).toEqual([])
  })

  it('returns a Warning alert for a category exactly at the threshold', () => {
    const alerts = service.evaluateAlerts([atThreshold], 80)

    expect(alerts).toHaveLength(1)
    expect(alerts[0].level).toBe(AlertLevel.Warning)
    expect(alerts[0].categoryName).toBe('Transport')
  })

  it('returns a Warning alert for a category above the threshold but below 100%', () => {
    const alerts = service.evaluateAlerts([aboveThreshold], 80)

    expect(alerts).toHaveLength(1)
    expect(alerts[0].level).toBe(AlertLevel.Warning)
  })

  it('returns a Critical alert for a category at exactly 100%', () => {
    const alerts = service.evaluateAlerts([atOneHundred], 80)

    expect(alerts).toHaveLength(1)
    expect(alerts[0].level).toBe(AlertLevel.Critical)
  })

  it('returns a Critical alert for a category over 100% (overspent)', () => {
    const alerts = service.evaluateAlerts([overspent], 80)

    expect(alerts).toHaveLength(1)
    expect(alerts[0].level).toBe(AlertLevel.Critical)
  })

  it('does not return an alert for a category strictly below the threshold', () => {
    const alerts = service.evaluateAlerts([belowThreshold], 80)

    expect(alerts).toHaveLength(0)
  })

  it('handles mixed categories — returns only those at or above threshold', () => {
    const summaries = [
      belowThreshold,  // 50%  — excluded
      atThreshold,     // 80%  — Warning
      aboveThreshold,  // 90%  — Warning
      atOneHundred,    // 100% — Critical
      overspent,       // 125% — Critical
    ]

    const alerts = service.evaluateAlerts(summaries, 80)

    expect(alerts).toHaveLength(4)
  })

  it('populates the alert with the correct categoryName from the summary', () => {
    const alerts = service.evaluateAlerts([aboveThreshold], 80)

    expect(alerts[0].categoryName).toBe('Food')
  })

  it('populates the alert with the correct allocated, spent, and percentageSpent', () => {
    const alerts = service.evaluateAlerts([aboveThreshold], 80)
    const alert = alerts[0]

    expect(alert.allocated).toBe(5000)
    expect(alert.spent).toBe(4500)
    expect(alert.percentageSpent).toBe(90)
  })

  it('returns an empty array when the summaries array is empty', () => {
    expect(service.evaluateAlerts([], 80)).toEqual([])
  })

  it('respects a custom threshold of 50 — fires on a 51% category', () => {
    const fiftyOnePercent = makeSummary('Food', 5000, 2550) // 51%
    const alerts = service.evaluateAlerts([fiftyOnePercent], 50)

    expect(alerts).toHaveLength(1)
    expect(alerts[0].level).toBe(AlertLevel.Warning)
  })

  it('respects a custom threshold of 50 — does not fire on a 49% category', () => {
    const fortyNinePercent = makeSummary('Food', 5000, 2450) // 49%
    const alerts = service.evaluateAlerts([fortyNinePercent], 50)

    expect(alerts).toHaveLength(0)
  })

  it('always assigns Critical regardless of threshold when percentageSpent >= 100', () => {
    // Even with a threshold of 50, 100% is Critical — not Warning
    const alerts = service.evaluateAlerts([atOneHundred], 50)

    expect(alerts[0].level).toBe(AlertLevel.Critical)
  })

  it('returns alerts in the same order as the input summaries', () => {
    const summaries = [overspent, atThreshold, aboveThreshold]
    const alerts = service.evaluateAlerts(summaries, 80)

    expect(alerts.map(a => a.categoryName)).toEqual([
      'Miscellaneous',
      'Transport',
      'Food',
    ])
  })
})

// ─────────────────────────────────────────────
// getAlertMessage
// ─────────────────────────────────────────────
describe('AlertService.getAlertMessage', () => {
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
    spent: 2500,
    percentageSpent: 125,
    level: AlertLevel.Critical,
  }

  it('returns a message containing the category name for a Warning alert', () => {
    const message = service.getAlertMessage(warningAlert)
    expect(message).toContain('Food')
  })

  it('returns a message containing the percentage for a Warning alert', () => {
    const message = service.getAlertMessage(warningAlert)
    expect(message).toContain('90')
  })

  it('returns a message indicating warning severity — not critical language', () => {
    const message = service.getAlertMessage(warningAlert).toLowerCase()
    // Should mention "warning" or "close" — not "overspent" or "exceeded"
    expect(
      message.includes('warning') || message.includes('close') || message.includes('approaching')
    ).toBe(true)
  })

  it('returns a message containing the category name for a Critical alert', () => {
    const message = service.getAlertMessage(criticalAlert)
    expect(message).toContain('Transport')
  })

  it('returns a message indicating critical severity — overspent language', () => {
    const message = service.getAlertMessage(criticalAlert).toLowerCase()
    expect(
      message.includes('overspent') || message.includes('exceeded') || message.includes('over budget')
    ).toBe(true)
  })

  it('returns a non-empty string for both alert levels', () => {
    expect(service.getAlertMessage(warningAlert).length).toBeGreaterThan(0)
    expect(service.getAlertMessage(criticalAlert).length).toBeGreaterThan(0)
  })
})

// ─────────────────────────────────────────────
// hasActiveAlerts
// ─────────────────────────────────────────────
describe('AlertService.hasActiveAlerts', () => {
  it('returns true when there is at least one alert', () => {
    const alerts = service.evaluateAlerts([aboveThreshold], 80)
    expect(service.hasActiveAlerts(alerts)).toBe(true)
  })

  it('returns false when the alerts array is empty', () => {
    expect(service.hasActiveAlerts([])).toBe(false)
  })

  it('returns true when alerts contain only Critical level alerts', () => {
    const alerts = service.evaluateAlerts([atOneHundred], 80)
    expect(service.hasActiveAlerts(alerts)).toBe(true)
  })

  it('returns true when alerts contain only Warning level alerts', () => {
    const alerts = service.evaluateAlerts([aboveThreshold], 80)
    expect(service.hasActiveAlerts(alerts)).toBe(true)
  })
})

// ─────────────────────────────────────────────
// getCriticalAlerts
// ─────────────────────────────────────────────
describe('AlertService.getCriticalAlerts', () => {
  it('returns only Critical level alerts from a mixed array', () => {
    const allAlerts = service.evaluateAlerts(
      [belowThreshold, aboveThreshold, atOneHundred, overspent],
      80
    )

    const critical = service.getCriticalAlerts(allAlerts)

    expect(critical.every(a => a.level === AlertLevel.Critical)).toBe(true)
  })

  it('returns the correct number of Critical alerts', () => {
    const allAlerts = service.evaluateAlerts(
      [aboveThreshold, atOneHundred, overspent],
      80
    )

    // aboveThreshold → Warning, atOneHundred + overspent → Critical
    expect(service.getCriticalAlerts(allAlerts)).toHaveLength(2)
  })

  it('returns an empty array when there are no Critical alerts', () => {
    const warningOnlyAlerts = service.evaluateAlerts([aboveThreshold], 80)
    expect(service.getCriticalAlerts(warningOnlyAlerts)).toHaveLength(0)
  })

  it('returns an empty array when the input is empty', () => {
    expect(service.getCriticalAlerts([])).toEqual([])
  })
})

// ─────────────────────────────────────────────
// getWarningAlerts
// ─────────────────────────────────────────────
describe('AlertService.getWarningAlerts', () => {
  it('returns only Warning level alerts from a mixed array', () => {
    const allAlerts = service.evaluateAlerts(
      [aboveThreshold, atThreshold, atOneHundred, overspent],
      80
    )

    const warnings = service.getWarningAlerts(allAlerts)

    expect(warnings.every(a => a.level === AlertLevel.Warning)).toBe(true)
  })

  it('returns the correct number of Warning alerts', () => {
    const allAlerts = service.evaluateAlerts(
      [aboveThreshold, atThreshold, atOneHundred, overspent],
      80
    )

    // aboveThreshold + atThreshold → Warning, atOneHundred + overspent → Critical
    expect(service.getWarningAlerts(allAlerts)).toHaveLength(2)
  })

  it('returns an empty array when there are no Warning alerts', () => {
    const criticalOnlyAlerts = service.evaluateAlerts([atOneHundred], 80)
    expect(service.getWarningAlerts(criticalOnlyAlerts)).toHaveLength(0)
  })

  it('returns an empty array when the input is empty', () => {
    expect(service.getWarningAlerts([])).toEqual([])
  })
})