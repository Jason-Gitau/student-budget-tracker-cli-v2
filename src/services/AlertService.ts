/*
 ## What AlertService Needs to Do

`BudgetService` already computes alerts as part of `computePeriodSummary`, but `AlertService` owns the **pure threshold logic** in isolation. Any part of the app that needs to evaluate alerts against category summaries goes through here. Its responsibilities:

1. **`evaluateAlerts`** — takes `CategorySummary[]` + `alertThreshold`, returns `Alert[]` for only the categories that breach the threshold.
2. **`getAlertMessage`** — given a single `Alert`, returns a human-readable string for display in the `AlertBanner` UI component. Keeps message formatting out of the UI layer.
3. **`hasActiveAlerts`** — convenience boolean check. The Dashboard uses this to decide whether to render the alert panel at all.
4. **`getCriticalAlerts`** — filters to only `AlertLevel.Critical` alerts. Used for prominent top-level warnings.
5. **`getWarningAlerts`** — filters to only `AlertLevel.Warning`. Used separately in the UI.

------

## What the Agent Learns From This File

From the import:
```ts
import { AlertService } from '../../src/services/AlertService'
import { CategorySummary, Alert, AlertLevel } from '../../src/types/index'
```
- Create `src/services/AlertService.ts`, export a **class** `AlertService`
- No constructor dependencies — `new AlertService()` with no arguments
- Only imports from `src/types/index` — no dependency on `BudgetService` or `StorageService`

From the tests the agent learns the **precise logic rules**:

**The critical threshold boundary rule** — one test enforces this definitively:
```
percentageSpent >= 100            → Critical  (regardless of threshold)
percentageSpent >= threshold      → Warning
percentageSpent < threshold       → no alert
```

The `always assigns Critical regardless of threshold` test is the most important one here — it prevents a naive implementation that would assign `Warning` to a 100% category when the threshold is set to, say, `50`.

**`getAlertMessage`** — tested on content, not exact strings. The agent has freedom to word messages naturally as long as they contain the category name, the percentage, and severity-appropriate language. This is intentional — you don't want brittle tests that break when you tweak wording.

**`makeSummary` helper** — the agent notices `remaining` and `percentageSpent` are always derived from `allocated` and `spent`. This reinforces the design decision from `types/index.ts` that `CategorySummary` fields are never independently set.

---




*/



import { AlertLevel } from '../types/index'
import type { Alert, CategorySummary } from '../types/index'

export class AlertService {
  evaluateAlerts(summaries: CategorySummary[], threshold: number): Alert[] {
    const alerts: Alert[] = []

    for (const summary of summaries) {
      const percent = summary.percentageSpent
      if (percent < threshold) continue

      const level = percent >= 100 ? AlertLevel.Critical : AlertLevel.Warning
      alerts.push({
        categoryName: summary.name,
        allocated: summary.allocated,
        spent: summary.spent,
        percentageSpent: percent,
        level,
      })
    }

    return alerts
  }

  getAlertMessage(alert: Alert): string {
    const percentText = `${Math.round(alert.percentageSpent)}%`

    if (alert.level === AlertLevel.Critical) {
      return `${alert.categoryName} is overspent (${percentText}).`
    }

    return `${alert.categoryName} is approaching its budget limit (${percentText}).`
  }

  hasActiveAlerts(alerts: Alert[]): boolean {
    return alerts.length > 0
  }

  getCriticalAlerts(alerts: Alert[]): Alert[] {
    return alerts.filter(a => a.level === AlertLevel.Critical)
  }

  getWarningAlerts(alerts: Alert[]): Alert[] {
    return alerts.filter(a => a.level === AlertLevel.Warning)
  }
}

