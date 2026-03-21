/*
What dateUtils Needs to Do
Looking at the types, dates appear in three places — BudgetPeriod.startDate/endDate, Transaction.date, and period IDs. So the utility needs to:

isDateInPeriod — does a transaction's date fall within a budget period's range? Core to filtering transactions per period.
generateMonthlyPeriodId — given a date, produce "2026-03". Used when creating a monthly budget.
generateSemesterPeriodId — given a date, produce "2026-S1" or "2026-S2". S1 = Jan–Jun, S2 = Jul–Dec.
getMonthDateRange — given a date, return { startDate, endDate } for that calendar month.
getSemesterDateRange — same but for the semester window.
getPreviousPeriodId — given "2026-03" + PeriodType.Monthly, return "2026-02". This is what powers "check last month." Handles year rollover too.
formatDisplayDate — "2026-03-21" → "21 Mar 2026" for UI display.
*/
const shortMonthNames = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

function parseIsoDate(date: string): { year: number; month: number; day: number } {
  const [yearRaw, monthRaw, dayRaw] = date.split('-')
  return {
    year: Number(yearRaw),
    month: Number(monthRaw),
    day: Number(dayRaw),
  }
}

export function isDateInPeriod(date: string, startDate: string, endDate: string): boolean {
  return date >= startDate && date <= endDate
}

export function generateMonthlyPeriodId(date: string): string {
  return date.slice(0, 7)
}

export function generateSemesterPeriodId(date: string): string {
  const { year, month } = parseIsoDate(date)
  const semester = month <= 6 ? 'S1' : 'S2'
  return `${year}-${semester}`
}

export function getMonthDateRange(date: string): { startDate: string; endDate: string } {
  const { year, month } = parseIsoDate(date)
  const monthIndex = month - 1
  const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()

  const startDate = `${year}-${pad2(month)}-01`
  const endDate = `${year}-${pad2(month)}-${pad2(lastDay)}`
  return { startDate, endDate }
}

export function getSemesterDateRange(date: string): { startDate: string; endDate: string } {
  const { year, month } = parseIsoDate(date)
  if (month <= 6) {
    return { startDate: `${year}-01-01`, endDate: `${year}-06-30` }
  }
  return { startDate: `${year}-07-01`, endDate: `${year}-12-31` }
}

export function getPreviousPeriodId(
  currentPeriodId: string,
  periodType: 'monthly' | 'semester',
): string {
  if (periodType === 'monthly') {
    const [yearRaw, monthRaw] = currentPeriodId.split('-')
    const year = Number(yearRaw)
    const month = Number(monthRaw)

    if (month === 1) return `${year - 1}-12`
    return `${year}-${pad2(month - 1)}`
  }

  const [yearRaw, semesterRaw] = currentPeriodId.split('-')
  const year = Number(yearRaw)
  return semesterRaw === 'S2' ? `${year}-S1` : `${year - 1}-S2`
}

export function formatDisplayDate(date: string): string {
  const { year, month, day } = parseIsoDate(date)
  const monthName = shortMonthNames[month - 1] ?? '???'
  return `${pad2(day)} ${monthName} ${year}`
}

