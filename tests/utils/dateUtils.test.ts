// tests/utils/dateUtils.test.ts
import { describe, it, expect } from 'vitest'
import {
  isDateInPeriod,
  generateMonthlyPeriodId,
  generateSemesterPeriodId,
  getMonthDateRange,
  getSemesterDateRange,
  getPreviousPeriodId,
  formatDisplayDate,
} from '../../src/utils/dateUtils'
import { PeriodType } from '../../src/types/index'

// ─────────────────────────────────────────────
// isDateInPeriod
// ─────────────────────────────────────────────
describe('isDateInPeriod', () => {
  it('returns true when date falls on the start date', () => {
    expect(isDateInPeriod('2026-03-01', '2026-03-01', '2026-03-31')).toBe(true)
  })

  it('returns true when date falls on the end date', () => {
    expect(isDateInPeriod('2026-03-31', '2026-03-01', '2026-03-31')).toBe(true)
  })

  it('returns true when date falls strictly between start and end', () => {
    expect(isDateInPeriod('2026-03-15', '2026-03-01', '2026-03-31')).toBe(true)
  })

  it('returns false when date is before the start date', () => {
    expect(isDateInPeriod('2026-02-28', '2026-03-01', '2026-03-31')).toBe(false)
  })

  it('returns false when date is after the end date', () => {
    expect(isDateInPeriod('2026-04-01', '2026-03-01', '2026-03-31')).toBe(false)
  })

  it('works correctly across a year boundary', () => {
    expect(isDateInPeriod('2026-01-15', '2025-07-01', '2026-06-30')).toBe(true)
  })
})

// ─────────────────────────────────────────────
// generateMonthlyPeriodId
// ─────────────────────────────────────────────
describe('generateMonthlyPeriodId', () => {
  it('generates a correct ID for a mid-year month', () => {
    expect(generateMonthlyPeriodId('2026-03-21')).toBe('2026-03')
  })

  it('generates a correct ID for January (zero-pads the month)', () => {
    expect(generateMonthlyPeriodId('2026-01-01')).toBe('2026-01')
  })

  it('generates a correct ID for December', () => {
    expect(generateMonthlyPeriodId('2026-12-31')).toBe('2026-12')
  })
})

// ─────────────────────────────────────────────
// generateSemesterPeriodId
// ─────────────────────────────────────────────
describe('generateSemesterPeriodId', () => {
  it('returns S1 for a date in January', () => {
    expect(generateSemesterPeriodId('2026-01-10')).toBe('2026-S1')
  })

  it('returns S1 for a date in June', () => {
    expect(generateSemesterPeriodId('2026-06-30')).toBe('2026-S1')
  })

  it('returns S2 for a date in July', () => {
    expect(generateSemesterPeriodId('2026-07-01')).toBe('2026-S2')
  })

  it('returns S2 for a date in December', () => {
    expect(generateSemesterPeriodId('2026-12-31')).toBe('2026-S2')
  })

  it('returns S1 for a date exactly on the S1/S2 boundary start — Jan 1', () => {
    expect(generateSemesterPeriodId('2026-01-01')).toBe('2026-S1')
  })
})

// ─────────────────────────────────────────────
// getMonthDateRange
// ─────────────────────────────────────────────
describe('getMonthDateRange', () => {
  it('returns the correct range for March (31-day month)', () => {
    expect(getMonthDateRange('2026-03-15')).toEqual({
      startDate: '2026-03-01',
      endDate: '2026-03-31',
    })
  })

  it('returns the correct range for April (30-day month)', () => {
    expect(getMonthDateRange('2026-04-10')).toEqual({
      startDate: '2026-04-01',
      endDate: '2026-04-30',
    })
  })

  it('returns the correct range for February in a non-leap year', () => {
    expect(getMonthDateRange('2026-02-14')).toEqual({
      startDate: '2026-02-01',
      endDate: '2026-02-28',
    })
  })

  it('returns the correct range for February in a leap year', () => {
    expect(getMonthDateRange('2024-02-14')).toEqual({
      startDate: '2024-02-01',
      endDate: '2024-02-29',
    })
  })
})

// ─────────────────────────────────────────────
// getSemesterDateRange
// ─────────────────────────────────────────────
describe('getSemesterDateRange', () => {
  it('returns Jan 1 to Jun 30 for a date in S1', () => {
    expect(getSemesterDateRange('2026-03-21')).toEqual({
      startDate: '2026-01-01',
      endDate: '2026-06-30',
    })
  })

  it('returns Jul 1 to Dec 31 for a date in S2', () => {
    expect(getSemesterDateRange('2026-09-15')).toEqual({
      startDate: '2026-07-01',
      endDate: '2026-12-31',
    })
  })

  it('returns correct range for a date exactly on S1 start (Jan 1)', () => {
    expect(getSemesterDateRange('2026-01-01')).toEqual({
      startDate: '2026-01-01',
      endDate: '2026-06-30',
    })
  })

  it('returns correct range for a date exactly on S2 end (Dec 31)', () => {
    expect(getSemesterDateRange('2026-12-31')).toEqual({
      startDate: '2026-07-01',
      endDate: '2026-12-31',
    })
  })
})

// ─────────────────────────────────────────────
// getPreviousPeriodId
// ─────────────────────────────────────────────
describe('getPreviousPeriodId', () => {
  it('returns the previous month for a mid-year monthly period', () => {
    expect(getPreviousPeriodId('2026-03', PeriodType.Monthly)).toBe('2026-02')
  })

  it('rolls back to December of the previous year from January', () => {
    expect(getPreviousPeriodId('2026-01', PeriodType.Monthly)).toBe('2025-12')
  })

  it('zero-pads single-digit months correctly', () => {
    expect(getPreviousPeriodId('2026-10', PeriodType.Monthly)).toBe('2026-09')
  })

  it('returns S1 of the same year when current period is S2', () => {
    expect(getPreviousPeriodId('2026-S2', PeriodType.Semester)).toBe('2026-S1')
  })

  it('returns S2 of the previous year when current period is S1', () => {
    expect(getPreviousPeriodId('2026-S1', PeriodType.Semester)).toBe('2025-S2')
  })
})

// ─────────────────────────────────────────────
// formatDisplayDate
// ─────────────────────────────────────────────
describe('formatDisplayDate', () => {
  it('formats a mid-month date correctly', () => {
    expect(formatDisplayDate('2026-03-21')).toBe('21 Mar 2026')
  })

  it('formats the first of a month correctly', () => {
    expect(formatDisplayDate('2026-01-01')).toBe('01 Jan 2026')
  })

  it('formats the last day of a year correctly', () => {
    expect(formatDisplayDate('2025-12-31')).toBe('31 Dec 2025')
  })

  it('formats a date in a double-digit month correctly', () => {
    expect(formatDisplayDate('2026-11-05')).toBe('05 Nov 2026')
  })
})