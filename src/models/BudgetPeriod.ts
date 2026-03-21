import type { BudgetPeriod } from '../types/index'

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

export function validateBudgetPeriod(period: BudgetPeriod): void {
  if (period.id.trim().length === 0) throw new Error('Budget period id cannot be empty')

  if (period.totalAllocated <= 0) {
    throw new Error('Total allocated budget must be greater than zero')
  }

  if (period.categories.length === 0) throw new Error('At least one category is required')

  for (const category of period.categories) {
    if (category.name.trim().length === 0) throw new Error('Category name cannot be empty')
    if (category.allocated <= 0) throw new Error('Allocated amount must be greater than zero')
  }

  const names = period.categories.map(c => c.name)
  if (new Set(names).size !== names.length) {
    throw new Error('Duplicate category names are not allowed')
  }

  const totalCategoryAllocated = sum(period.categories.map(c => c.allocated))
  if (totalCategoryAllocated > period.totalAllocated) {
    throw new Error('Category allocations exceed total budget')
  }

  if (period.startDate.trim().length === 0) throw new Error('Start date cannot be empty')
  if (period.endDate.trim().length === 0) throw new Error('End date cannot be empty')

  if (period.startDate >= period.endDate) {
    throw new Error('Start date must be before end date')
  }
}

export function isBudgetPeriodActive(period: BudgetPeriod, date: string): boolean {
  return date >= period.startDate && date <= period.endDate
}

