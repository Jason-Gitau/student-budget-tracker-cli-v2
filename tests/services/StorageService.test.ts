// tests/services/StorageService.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as fs from 'node:fs/promises'
import { StorageService, getDefaultData } from '../../src/services/StorageService'
import { AppData, PeriodType, TransactionType, IncomeSource } from '../../src/types/index'

// ─────────────────────────────────────────────
// Mock the entire fs/promises module.
// The agent must import from 'node:fs/promises' in StorageService.ts
// for this mock to intercept correctly.
// ─────────────────────────────────────────────
vi.mock('node:fs/promises')

// ─────────────────────────────────────────────
// Shared test fixtures
// ─────────────────────────────────────────────
const mockAppData: AppData = {
  settings: {
    currency: 'KES',
    alertThreshold: 80,
  },
  budgets: [
    {
      id: '2026-03',
      periodType: PeriodType.Monthly,
      startDate: '2026-03-01',
      endDate: '2026-03-31',
      totalAllocated: 15000,
      categories: [
        { name: 'Food', allocated: 5000 },
        { name: 'Transport', allocated: 2000 },
      ],
    },
  ],
  transactions: [
    {
      id: 'uuid-001',
      date: '2026-03-10',
      type: TransactionType.Expense,
      amount: 150,
      category: 'Food',
      description: 'Lunch',
      incomeSource: null,
    },
    {
      id: 'uuid-002',
      date: '2026-03-01',
      type: TransactionType.Income,
      amount: 18000,
      category: null,
      description: 'HELB disbursement',
      incomeSource: IncomeSource.HELB,
    },
  ],
}

// ─────────────────────────────────────────────
// getDefaultData
// ─────────────────────────────────────────────
describe('getDefaultData', () => {
  it('returns default currency as KES', () => {
    expect(getDefaultData().settings.currency).toBe('KES')
  })

  it('returns default alertThreshold as 80', () => {
    expect(getDefaultData().settings.alertThreshold).toBe(80)
  })

  it('returns empty budgets array', () => {
    expect(getDefaultData().budgets).toEqual([])
  })

  it('returns empty transactions array', () => {
    expect(getDefaultData().transactions).toEqual([])
  })

  it('returns a fresh object each call — not a shared reference', () => {
    const first = getDefaultData()
    const second = getDefaultData()
    first.settings.currency = 'USD'
    expect(second.settings.currency).toBe('KES')
  })
})

// ─────────────────────────────────────────────
// StorageService.loadData
// ─────────────────────────────────────────────
describe('StorageService.loadData', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns parsed AppData when the file exists and is valid JSON', async () => {
    vi.mocked(fs.readFile).mockResolvedValue(
      JSON.stringify(mockAppData) as any
    )

    const service = new StorageService()
    const result = await service.loadData()

    expect(result).toEqual(mockAppData)
  })

  it('returns default data when the file does not exist (ENOENT)', async () => {
    const error = Object.assign(new Error('File not found'), { code: 'ENOENT' })
    vi.mocked(fs.readFile).mockRejectedValue(error)

    const service = new StorageService()
    const result = await service.loadData()

    expect(result).toEqual(getDefaultData())
  })

  it('throws a meaningful error when the file contains malformed JSON', async () => {
    vi.mocked(fs.readFile).mockResolvedValue('{ invalid json :::' as any)

    const service = new StorageService()
    await expect(service.loadData()).rejects.toThrow('Failed to parse budget data')
  })

  it('throws a meaningful error on unexpected filesystem errors', async () => {
    const error = Object.assign(new Error('Permission denied'), { code: 'EACCES' })
    vi.mocked(fs.readFile).mockRejectedValue(error)

    const service = new StorageService()
    await expect(service.loadData()).rejects.toThrow('Failed to load budget data')
  })

  it('reads from the correct file path: data/budget.json', async () => {
    vi.mocked(fs.readFile).mockResolvedValue(
      JSON.stringify(mockAppData) as any
    )

    const service = new StorageService()
    await service.loadData()

    expect(fs.readFile).toHaveBeenCalledWith(
      expect.stringContaining('data/budget.json'),
      'utf-8'
    )
  })
})

// ─────────────────────────────────────────────
// StorageService.saveData
// ─────────────────────────────────────────────
describe('StorageService.saveData', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(fs.mkdir).mockResolvedValue(undefined)
    vi.mocked(fs.writeFile).mockResolvedValue(undefined)
  })

  it('writes valid JSON to the correct file path', async () => {
    const service = new StorageService()
    await service.saveData(mockAppData)

    expect(fs.writeFile).toHaveBeenCalledWith(
      expect.stringContaining('data/budget.json'),
      expect.any(String),
      'utf-8'
    )
  })

  it('writes formatted JSON (indented with 2 spaces)', async () => {
    const service = new StorageService()
    await service.saveData(mockAppData)

    const writtenContent = vi.mocked(fs.writeFile).mock.calls[0][1] as string
    expect(writtenContent).toBe(JSON.stringify(mockAppData, null, 2))
  })

  it('ensures the data directory exists before writing', async () => {
    const service = new StorageService()
    await service.saveData(mockAppData)

    expect(fs.mkdir).toHaveBeenCalledWith(
      expect.stringContaining('data'),
      { recursive: true }
    )
  })

  it('creates the data directory before writing — mkdir is called first', async () => {
    const callOrder: string[] = []
    vi.mocked(fs.mkdir).mockImplementation(async () => {
      callOrder.push('mkdir')
      return undefined
    })
    vi.mocked(fs.writeFile).mockImplementation(async () => {
      callOrder.push('writeFile')
    })

    const service = new StorageService()
    await service.saveData(mockAppData)

    expect(callOrder).toEqual(['mkdir', 'writeFile'])
  })

  it('throws a meaningful error when writeFile fails', async () => {
    vi.mocked(fs.writeFile).mockRejectedValue(new Error('Disk full'))

    const service = new StorageService()
    await expect(service.saveData(mockAppData)).rejects.toThrow('Failed to save budget data')
  })

  it('the written JSON round-trips back to the original AppData', async () => {
    const service = new StorageService()
    await service.saveData(mockAppData)

    const writtenContent = vi.mocked(fs.writeFile).mock.calls[0][1] as string
    const parsed = JSON.parse(writtenContent)

    expect(parsed).toEqual(mockAppData)
  })
})