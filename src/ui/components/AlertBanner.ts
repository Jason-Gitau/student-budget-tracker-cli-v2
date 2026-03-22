import { AlertLevel } from '../../types'
import type { Alert } from '../../types'

function describeAlert(alert: Alert): string {
  if (alert.level === AlertLevel.Critical) {
    return `CRITICAL: ${alert.categoryName} exceeded budget at ${Math.trunc(alert.percentageSpent)}% spent`
  }

  return `WARNING: ${alert.categoryName} is approaching the limit at ${Math.trunc(alert.percentageSpent)}% spent`
}

export interface AlertBannerProps {
  alerts: Alert[]
}

export function AlertBanner({ alerts }: AlertBannerProps): string {
  if (alerts.length === 0) {
    return ''
  }

  const lines = ['ACTIVE ALERTS']
  for (const alert of alerts) {
    lines.push(describeAlert(alert))
  }

  return lines.join('\n')
}
