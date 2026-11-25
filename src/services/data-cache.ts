import { Budget, listBudgets, listTransactions, Transaction } from '@/database';

let transactionsCache: Transaction[] | undefined;
let budgetsCache: Budget[] | undefined;

export function getTransactionsCache() {
  return transactionsCache ?? [];
}

export function getBudgetsCache() {
  return budgetsCache ?? [];
}

export async function refreshTransactionsCache() {
  const rows = await listTransactions();
  transactionsCache = rows;
  return rows;
}

export async function refreshBudgetsCache() {
  const rows = await listBudgets();
  budgetsCache = rows;
  return rows;
}
