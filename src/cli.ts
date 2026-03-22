import * as fs from 'node:fs/promises'
import { Interface, createInterface } from 'node:readline/promises'
import { stdin as input, stdout as output } from 'node:process'
import { getDefaultData, StorageService } from './services/StorageService'
import { BudgetService } from './services/BudgetService'
import { TransactionService } from './services/TransactionService'
import { Dashboard } from './ui/screens/Dashboard'
import { DEFAULT_CATEGORIES } from './models/Category'
import {
  formatCurrency,
  formatPeriodLabel,
} from './utils/formatters'
import { formatDisplayDate } from './utils/dateUtils'
import { IncomeSource, PeriodType, TransactionType } from './types'
import type { AppData, BudgetPeriod, CategoryAllocation, Transaction } from './types'

const DATA_FILE_PATH = 'data/budget.json'
let prompt: Interface | null = null

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

function pickDisplayPeriod(periods: BudgetPeriod[], date = getTodayIso()): BudgetPeriod | null {
  if (periods.length === 0) return null

  const budgetService = new BudgetService()
  const active = budgetService.getActivePeriod(periods, date)
  if (active) return active

  return [...periods].sort((left, right) => right.startDate.localeCompare(left.startDate))[0] ?? null
}

function sortTransactionsByDate(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((left, right) => left.date.localeCompare(right.date))
}

function createTemporaryPeriod(date: string): BudgetPeriod {
  return {
    id: date.slice(0, 7),
    periodType: PeriodType.Monthly,
    startDate: `${date.slice(0, 7)}-01`,
    endDate: `${date.slice(0, 7)}-31`,
    totalAllocated: 1,
    categories: [{ name: 'Placeholder', allocated: 1 }],
  }
}

function renderAppHeader(title?: string): string {
  if (!title) return 'Student Budget CLI'
  return ['Student Budget CLI', title].join('\n')
}

function renderDashboard(data: AppData, period: BudgetPeriod): string {
  const budgetService = new BudgetService()
  const summary = budgetService.computePeriodSummary(
    period,
    data.transactions,
    data.settings.alertThreshold,
  )

  return [
    renderAppHeader(`Viewing ${formatPeriodLabel(period.id, period.periodType)}`),
    '',
    Dashboard({
      summary,
      currency: data.settings.currency,
      alertThreshold: data.settings.alertThreshold,
    }),
  ].join('\n')
}

function renderTransactions(data: AppData, period: BudgetPeriod): string {
  const transactionService = new TransactionService()
  const transactions = sortTransactionsByDate(
    transactionService.getTransactionsForPeriod(data.transactions, period),
  )

  if (transactions.length === 0) {
    return [
      renderAppHeader(`Transactions For ${formatPeriodLabel(period.id, period.periodType)}`),
      '',
      'No transactions found for this period.',
    ].join('\n')
  }

  const lines = [
    renderAppHeader(`Transactions For ${formatPeriodLabel(period.id, period.periodType)}`),
    '',
  ]

  for (const transaction of transactions) {
    const detail =
      transaction.type === TransactionType.Income
        ? `source: ${transaction.incomeSource ?? 'Unknown'}`
        : `category: ${transaction.category ?? 'Uncategorized'}`

    lines.push(
      `${formatDisplayDate(transaction.date)} | ${transaction.type.toUpperCase()} | ${formatCurrency(transaction.amount, data.settings.currency)} | ${detail} | ${transaction.description}`,
    )
  }

  return lines.join('\n')
}

function printHelp(): void {
  console.log(
    [
      'Student Budget CLI',
      '',
      'Commands:',
      '  npm run cli -- show [period-id]',
      '  npm run cli -- transactions [period-id]',
      '  npm run cli -- init',
      '  npm run cli -- add-period',
      '  npm run cli -- add-income',
      '  npm run cli -- add-expense',
      '  npm run cli -- help',
    ].join('\n'),
  )
}

async function ask(question: string): Promise<string> {
  if (!prompt) {
    throw new Error('Prompt is not initialized')
  }

  return (await prompt.question(question)).trim()
}

async function askRequired(question: string, fallback?: string): Promise<string> {
  while (true) {
    const suffix = fallback ? ` [${fallback}]` : ''
    const answer = await ask(`${question}${suffix}: `)
    const value = answer.length === 0 && fallback ? fallback : answer
    if (value.trim().length > 0) return value.trim()
    console.log('A value is required.')
  }
}

async function askNumber(question: string, options?: { min?: number; fallback?: number }): Promise<number> {
  while (true) {
    const fallbackText = options?.fallback !== undefined ? ` [${options.fallback}]` : ''
    const answer = await ask(`${question}${fallbackText}: `)
    const raw = answer.length === 0 && options?.fallback !== undefined ? String(options.fallback) : answer
    const value = Number(raw)
    if (!Number.isFinite(value)) {
      console.log('Enter a valid number.')
      continue
    }
    if (options?.min !== undefined && value < options.min) {
      console.log(`Enter a number greater than or equal to ${options.min}.`)
      continue
    }
    return value
  }
}

async function askYesNo(question: string, fallback = true): Promise<boolean> {
  const label = fallback ? 'Y/n' : 'y/N'
  while (true) {
    const answer = (await ask(`${question} [${label}]: `)).toLowerCase()
    if (answer.length === 0) return fallback
    if (answer === 'y' || answer === 'yes') return true
    if (answer === 'n' || answer === 'no') return false
    console.log('Enter y or n.')
  }
}

async function askChoice<T extends string>(
  question: string,
  options: readonly T[],
  labels?: Record<T, string>,
): Promise<T> {
  console.log(question)
  options.forEach((option, index) => {
    const label = labels?.[option] ?? option
    console.log(`  ${index + 1}. ${label}`)
  })

  while (true) {
    const answer = await ask('Select an option by number: ')
    const index = Number(answer) - 1
    const value = options[index]
    if (value) return value
    console.log('Select one of the listed options.')
  }
}

function ensureUniquePeriodId(periods: BudgetPeriod[], periodId: string): void {
  if (periods.some(period => period.id === periodId)) {
    throw new Error(`Budget period "${periodId}" already exists`)
  }
}

async function collectCustomCategories(): Promise<CategoryAllocation[]> {
  const categories: CategoryAllocation[] = []

  while (true) {
    const name = await ask('Category name (leave blank to finish): ')
    if (name.length === 0) break

    const allocation = await askNumber(`Allocation for ${name}`, { min: 0.01 })
    categories.push({ name, allocated: allocation })
  }

  if (categories.length === 0) {
    throw new Error('At least one category is required')
  }

  return categories
}

async function collectDefaultCategories(): Promise<CategoryAllocation[]> {
  const categories: CategoryAllocation[] = []

  for (const category of DEFAULT_CATEGORIES) {
    const allocation = await askNumber(`Allocation for ${category.name} (0 to skip)`, {
      min: 0,
      fallback: 0,
    })
    if (allocation > 0) {
      categories.push({ name: category.name, allocated: allocation })
    }
  }

  if (categories.length === 0) {
    throw new Error('At least one category is required')
  }

  return categories
}

async function commandInit(storageService: StorageService): Promise<void> {
  try {
    await fs.access(DATA_FILE_PATH)
    const overwrite = await askYesNo('budget.json already exists. Overwrite it with a blank file?', false)
    if (!overwrite) {
      console.log('Init cancelled.')
      return
    }
  } catch {
    // File does not exist. Continue.
  }

  await storageService.saveData(getDefaultData())
  console.log(`Initialized ${DATA_FILE_PATH}`)
}

async function commandAddPeriod(storageService: StorageService): Promise<void> {
  const data = await storageService.loadData()
  const budgetService = new BudgetService()

  const periodType = await askChoice(
    'Choose a budget period type:',
    [PeriodType.Monthly, PeriodType.Semester] as const,
    {
      [PeriodType.Monthly]: 'Monthly',
      [PeriodType.Semester]: 'Semester',
    },
  )
  const date = await askRequired('Anchor date (YYYY-MM-DD)', getTodayIso())
  const totalAllocated = await askNumber('Total allocated budget', { min: 0.01 })
  const useDefaults = await askYesNo('Use the default category template?', true)
  const categories = useDefaults
    ? await collectDefaultCategories()
    : await collectCustomCategories()

  const period = budgetService.createBudgetPeriod({
    periodType,
    date,
    totalAllocated,
    categories,
  })

  ensureUniquePeriodId(data.budgets, period.id)
  data.budgets.push(period)
  await storageService.saveData(data)

  console.log(`Added ${formatPeriodLabel(period.id, period.periodType)} with ${period.categories.length} categories.`)
}

async function commandAddIncome(storageService: StorageService): Promise<void> {
  const data = await storageService.loadData()
  const budgetService = new BudgetService()
  const transactionService = new TransactionService()

  const date = await askRequired('Income date (YYYY-MM-DD)', getTodayIso())
  const amount = await askNumber('Income amount', { min: 0.01 })
  const description = await askRequired('Description')
  const incomeSource = await askChoice(
    'Choose an income source:',
    [IncomeSource.HELB, IncomeSource.Allowance, IncomeSource.SideHustle, IncomeSource.Other] as const,
  )

  const referencePeriod =
    budgetService.getActivePeriod(data.budgets, date) ??
    pickDisplayPeriod(data.budgets, date) ??
    createTemporaryPeriod(date)

  const transaction = transactionService.addTransaction(
    {
      date,
      type: TransactionType.Income,
      amount,
      category: null,
      description,
      incomeSource,
    },
    referencePeriod,
  )

  data.transactions.push(transaction)
  await storageService.saveData(data)

  console.log(`Added income of ${formatCurrency(amount, data.settings.currency)} on ${date}.`)
}

function getPeriodForExpense(data: AppData, date: string): BudgetPeriod {
  const budgetService = new BudgetService()
  const period = budgetService.getActivePeriod(data.budgets, date)
  if (!period) {
    throw new Error(`No budget period covers ${date}. Add a period first.`)
  }
  return period
}

async function commandAddExpense(storageService: StorageService): Promise<void> {
  const data = await storageService.loadData()
  const transactionService = new TransactionService()

  const date = await askRequired('Expense date (YYYY-MM-DD)', getTodayIso())
  const period = getPeriodForExpense(data, date)
  const amount = await askNumber('Expense amount', { min: 0.01 })
  const description = await askRequired('Description')

  console.log(`Available categories for ${formatPeriodLabel(period.id, period.periodType)}:`)
  period.categories.forEach((category, index) => {
    console.log(`  ${index + 1}. ${category.name}`)
  })

  let categoryName = ''
  while (categoryName.length === 0) {
    const selected = await ask('Select a category by number: ')
    const category = period.categories[Number(selected) - 1]
    if (!category) {
      console.log('Select one of the listed categories.')
      continue
    }
    categoryName = category.name
  }

  const transaction = transactionService.addTransaction(
    {
      date,
      type: TransactionType.Expense,
      amount,
      category: categoryName,
      description,
      incomeSource: null,
    },
    period,
  )

  data.transactions.push(transaction)
  await storageService.saveData(data)

  console.log(`Added expense of ${formatCurrency(amount, data.settings.currency)} to ${categoryName}.`)
}

async function commandShow(storageService: StorageService, periodId?: string): Promise<void> {
  const data = await storageService.loadData()
  const budgetService = new BudgetService()
  const period = periodId
    ? budgetService.getPeriodById(data.budgets, periodId)
    : pickDisplayPeriod(data.budgets)

  if (!period) {
    console.log(
      [
        renderAppHeader(),
        '',
        'No budget periods found.',
        'Run `npm run cli -- add-period` to create your first budget.',
      ].join('\n'),
    )
    return
  }

  console.log(renderDashboard(data, period))
}

async function commandTransactions(storageService: StorageService, periodId?: string): Promise<void> {
  const data = await storageService.loadData()
  const budgetService = new BudgetService()
  const period = periodId
    ? budgetService.getPeriodById(data.budgets, periodId)
    : pickDisplayPeriod(data.budgets)

  if (!period) {
    console.log(
      [
        renderAppHeader(),
        '',
        'No budget periods found.',
        'Run `npm run cli -- add-period` to create your first budget.',
      ].join('\n'),
    )
    return
  }

  console.log(renderTransactions(data, period))
}

async function main(): Promise<void> {
  const storageService = new StorageService()
  const [command = 'show', ...args] = process.argv.slice(2)
  prompt = createInterface({ input, output })

  try {
    switch (command) {
      case 'help':
        printHelp()
        return
      case 'init':
        await commandInit(storageService)
        return
      case 'add-period':
        await commandAddPeriod(storageService)
        return
      case 'add-income':
        await commandAddIncome(storageService)
        return
      case 'add-expense':
        await commandAddExpense(storageService)
        return
      case 'show':
        await commandShow(storageService, args[0])
        return
      case 'transactions':
        await commandTransactions(storageService, args[0])
        return
      default:
        printHelp()
        throw new Error(`Unknown command "${command}"`)
    }
  } finally {
    prompt.close()
    prompt = null
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown error'
  console.error(`Failed to start CLI: ${message}`)
  process.exitCode = 1
})
