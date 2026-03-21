import type { CategoryAllocation } from '../types/index'

const defaultCategoriesSource: CategoryAllocation[] = [
  { name: 'Food', allocated: 1 },
  { name: 'Transport', allocated: 1 },
  { name: 'Rent', allocated: 1 },
  { name: 'Airtime/Data', allocated: 1 },
  { name: 'Entertainment', allocated: 1 },
  { name: 'Miscellaneous', allocated: 1 },
]

export const DEFAULT_CATEGORIES: CategoryAllocation[] = defaultCategoriesSource.map(c => ({
  ...c,
}))

export function createCategory(name: string, allocated: number): CategoryAllocation {
  const trimmedName = name.trim()
  if (trimmedName.length === 0) throw new Error('Category name cannot be empty')
  if (allocated <= 0) throw new Error('Allocated amount must be greater than zero')
  return { name: trimmedName, allocated }
}

export function isValidCategoryName(name: string, categories: CategoryAllocation[]): boolean {
  if (name.length === 0) return false
  return categories.some(c => c.name === name)
}

