import { TransactionType } from '../types/index'
import type { Transaction } from '../types/index'

function isNonEmptyString(value: string): boolean {
  return value.trim().length > 0
}

export function validateTransaction(transaction: Transaction): void {
  if (!isNonEmptyString(transaction.id)) throw new Error('Transaction id cannot be empty')
  if (transaction.amount <= 0) throw new Error('Amount must be greater than zero')
  if (!isNonEmptyString(transaction.date)) throw new Error('Date cannot be empty')
  if (!isNonEmptyString(transaction.description)) throw new Error('Description cannot be empty')

  if (transaction.type === TransactionType.Expense) {
    if (transaction.category === null) {
      throw new Error('Expense transactions must have a category')
    }
    if (transaction.incomeSource !== null) {
      throw new Error('Expense transactions must not have an income source')
    }
    return
  }

  if (transaction.incomeSource === null) {
    throw new Error('Income transactions must have an income source')
  }
  if (transaction.category !== null) {
    throw new Error('Income transactions must not have a category')
  }
}

export function isExpense(transaction: Transaction): boolean {
  return transaction.type === TransactionType.Expense
}

export function isIncome(transaction: Transaction): boolean {
  return transaction.type === TransactionType.Income
}

