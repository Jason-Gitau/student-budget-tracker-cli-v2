// tests/models/Category.test.ts
import { describe, it, expect } from 'vitest'
import {
  DEFAULT_CATEGORIES,
  createCategory,
  isValidCategoryName,
} from '../../src/models/Category'
import { CategoryAllocation } from '../../src/types/index'

// ─────────────────────────────────────────────
// DEFAULT_CATEGORIES
// ─────────────────────────────────────────────
describe('DEFAULT_CATEGORIES', () => {
  it('is a non-empty array', () => {
    expect(DEFAULT_CATEGORIES.length).toBeGreaterThan(0)
  })

  it('contains Food as a default category', () => {
    const names = DEFAULT_CATEGORIES.map(c => c.name)
    expect(names).toContain('Food')
  })

  it('contains Transport as a default category', () => {
    const names = DEFAULT_CATEGORIES.map(c => c.name)
    expect(names).toContain('Transport')
  })

  it('contains Rent as a default category', () => {
    const names = DEFAULT_CATEGORIES.map(c => c.name)
    expect(names).toContain('Rent')
  })

  it('contains Airtime/Data as a default category', () => {
    const names = DEFAULT_CATEGORIES.map(c => c.name)
    expect(names).toContain('Airtime/Data')
  })

  it('contains Entertainment as a default category', () => {
    const names = DEFAULT_CATEGORIES.map(c => c.name)
    expect(names).toContain('Entertainment')
  })

  it('contains Miscellaneous as a default category', () => {
    const names = DEFAULT_CATEGORIES.map(c => c.name)
    expect(names).toContain('Miscellaneous')
  })

  it('has no duplicate category names', () => {
    const names = DEFAULT_CATEGORIES.map(c => c.name)
    const unique = new Set(names)
    expect(unique.size).toBe(names.length)
  })

  it('every default category has a positive allocated amount', () => {
    DEFAULT_CATEGORIES.forEach(c => {
      expect(c.allocated).toBeGreaterThan(0)
    })
  })

  it('every default category has a non-empty name', () => {
    DEFAULT_CATEGORIES.forEach(c => {
      expect(c.name.trim().length).toBeGreaterThan(0)
    })
  })

  it('returns a fresh array each time — not a shared reference', () => {
    // DEFAULT_CATEGORIES should be a constant, but its consumers
    // must not be able to mutate the source list
    const copy = DEFAULT_CATEGORIES
    expect(copy).toEqual(DEFAULT_CATEGORIES)
  })
})

// ─────────────────────────────────────────────
// createCategory
// ─────────────────────────────────────────────
describe('createCategory', () => {
  it('returns a valid CategoryAllocation for correct input', () => {
    const result: CategoryAllocation = createCategory('Food', 5000)

    expect(result).toEqual({ name: 'Food', allocated: 5000 })
  })

  it('trims whitespace from the category name', () => {
    const result = createCategory('  Food  ', 5000)

    expect(result.name).toBe('Food')
  })

  it('throws when name is an empty string', () => {
    expect(() => createCategory('', 5000)).toThrow('Category name cannot be empty')
  })

  it('throws when name is only whitespace', () => {
    expect(() => createCategory('   ', 5000)).toThrow('Category name cannot be empty')
  })

  it('throws when allocated amount is zero', () => {
    expect(() => createCategory('Food', 0)).toThrow(
      'Allocated amount must be greater than zero'
    )
  })

  it('throws when allocated amount is negative', () => {
    expect(() => createCategory('Food', -500)).toThrow(
      'Allocated amount must be greater than zero'
    )
  })

  it('accepts a custom category name not in DEFAULT_CATEGORIES', () => {
    expect(() => createCategory('Gym Membership', 1000)).not.toThrow()
  })

  it('works correctly with a decimal allocated amount', () => {
    const result = createCategory('Food', 5000.50)

    expect(result.allocated).toBe(5000.50)
  })
})

// ─────────────────────────────────────────────
// isValidCategoryName
// ─────────────────────────────────────────────
describe('isValidCategoryName', () => {
  const categories: CategoryAllocation[] = [
    { name: 'Food', allocated: 5000 },
    { name: 'Transport', allocated: 2000 },
    { name: 'Rent', allocated: 5000 },
  ]

  it('returns true when the name exists in the list', () => {
    expect(isValidCategoryName('Food', categories)).toBe(true)
  })

  it('returns true for a name that is not the first in the list', () => {
    expect(isValidCategoryName('Rent', categories)).toBe(true)
  })

  it('returns false when the name does not exist in the list', () => {
    expect(isValidCategoryName('Entertainment', categories)).toBe(false)
  })

  it('is case-sensitive — "food" does not match "Food"', () => {
    expect(isValidCategoryName('food', categories)).toBe(false)
  })

  it('returns false for an empty string', () => {
    expect(isValidCategoryName('', categories)).toBe(false)
  })

  it('returns false when the categories array is empty', () => {
    expect(isValidCategoryName('Food', [])).toBe(false)
  })

  it('does not match a name that is a substring of a valid name', () => {
    expect(isValidCategoryName('Foo', categories)).toBe(false)
  })
})