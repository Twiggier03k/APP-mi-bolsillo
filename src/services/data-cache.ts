import { Budget, listBudgets, listTransactions, Transaction } from '@/database';

let transactionsCache: Transaction[] | undefined;
let budgetsCache: Budget[] | undefined;
let transactionsRefresh: Promise<Transaction[]> | undefined;
let budgetsRefresh: Promise<Budget[]> | undefined;

export function getTransactionsCache() {
  return transactionsCache ?? [];
}

export function getBudgetsCache() {
  return budgetsCache ?? [];
}

export async function refreshTransactionsCache() {
  if (!transactionsRefresh) {
    transactionsRefresh = listTransactions().then(rows => {
      transactionsCache = rows;
      return rows;
    }).finally(() => { transactionsRefresh = undefined; });
  }
  return transactionsRefresh;
}

export async function refreshBudgetsCache() {
  if (!budgetsRefresh) {
    budgetsRefresh = listBudgets().then(rows => {
      budgetsCache = rows;
      return rows;
    }).finally(() => { budgetsRefresh = undefined; });
  }
  return budgetsRefresh;
}
