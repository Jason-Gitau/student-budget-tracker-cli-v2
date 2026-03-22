import { AlertLevel } from '../../types'
import type { CategorySummary } from '../../types'
import {
  formatCurrency,
  formatPercentage,
  formatRemainingAmount,
} from '../../utils/formatters'

function buildProgressBar(percentageSpent: number, width = 20): string {
  const bounded = Math.max(0, Math.min(percentageSpent, 100))
  const filled = Math.round((bounded / 100) * width)
  return `${'#'.repeat(filled)}${'-'.repeat(width - filled)}`
}

function describeAlertLevel(alertLevel: AlertLevel | null): string {
  if (alertLevel === AlertLevel.Warning) {
    return 'WARNING'
  }

  if (alertLevel === AlertLevel.Critical) {
    return 'CRITICAL'
  }

  return 'OK'
}

export interface CategoryBarProps {
  summary: CategorySummary
  alertLevel: AlertLevel | null
  currency: string
}

export function CategoryBar({
  summary,
  alertLevel,
  currency,
}: CategoryBarProps): string {
  const status = describeAlertLevel(alertLevel)
  const percentage = formatPercentage(summary.percentageSpent)
  const spent = formatCurrency(summary.spent, currency)
  const allocated = formatCurrency(summary.allocated, currency)
  const remaining = formatRemainingAmount(summary.remaining, currency)
  const bar = buildProgressBar(summary.percentageSpent)

  return [
    `${summary.name} [${status}] ${percentage}`,
    `${bar} Spent ${spent} of ${allocated}`,
    `Remaining ${remaining}`,
  ].join('\n')
}
