import { AlertLevel } from '../../types'
import type { PeriodSummary } from '../../types'
import { formatCurrency, formatPeriodLabel } from '../../utils/formatters'
import { AlertBanner } from '../components/AlertBanner'
import { CategoryBar } from '../components/CategoryBar'

function findAlertLevel(summary: PeriodSummary, categoryName: string): AlertLevel | null {
  return summary.alerts.find(alert => alert.categoryName === categoryName)?.level ?? null
}

export interface DashboardProps {
  summary: PeriodSummary
  currency: string
  alertThreshold: number
}

export function Dashboard({
  summary,
  currency,
  alertThreshold,
}: DashboardProps): string {
  const heading = formatPeriodLabel(summary.period.id, summary.period.periodType)
  const lines = [
    `${heading} (${summary.period.periodType}, threshold ${alertThreshold}%)`,
    `Income: ${formatCurrency(summary.totalIncome, currency)}`,
    `Expenses: ${formatCurrency(summary.totalExpenses, currency)}`,
    `Net Balance: ${formatCurrency(summary.netBalance, currency)}`,
    '',
    'Categories',
  ]

  for (const category of summary.categories) {
    lines.push(CategoryBar({
      summary: category,
      alertLevel: findAlertLevel(summary, category.name),
      currency,
    }))
  }

  const alertsPanel = AlertBanner({ alerts: summary.alerts })
  if (alertsPanel) {
    lines.push('', alertsPanel)
  }

  return lines.join('\n')
}
