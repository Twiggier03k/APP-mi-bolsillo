import { Budget, getBudgetRevision, getTransactionRevision, listBudgets, listTransactions, Transaction } from '@/database';

let transactionsCache: Transaction[] | undefined;
let budgetsCache: Budget[] | undefined;
let transactionsCacheRevision = -1;
let budgetsCacheRevision = -1;
let transactionsRefresh: { revision: number; promise: Promise<Transaction[]> } | undefined;
let budgetsRefresh: { revision: number; promise: Promise<Budget[]> } | undefined;

export function getTransactionsCache() {
  return transactionsCacheRevision === getTransactionRevision() ? transactionsCache ?? [] : [];
}

export function getBudgetsCache() {
  return budgetsCacheRevision === getBudgetRevision() ? budgetsCache ?? [] : [];
}

export async function refreshTransactionsCache() {
  const requestedRevision = getTransactionRevision();
  if (transactionsCache && transactionsCacheRevision === requestedRevision) return transactionsCache;
  if (transactionsRefresh?.revision === requestedRevision) return transactionsRefresh.promise;

  const refresh = (async () => {
    while (true) {
      const startRevision = getTransactionRevision();
      const rows = await listTransactions();
      const endRevision = getTransactionRevision();
      // A write or recurring-sync insert landed while the query was running.
      // Retry so callers never cache a snapshot from an older revision.
      if (startRevision !== endRevision) continue;
      transactionsCache = rows;
      transactionsCacheRevision = endRevision;
      return rows;
    }
  })();
  const entry = { revision: requestedRevision, promise: refresh };
  transactionsRefresh = entry;
  try {
    return await refresh;
  } finally {
    if (transactionsRefresh === entry) transactionsRefresh = undefined;
  }
}

export async function refreshBudgetsCache() {
  const requestedRevision = getBudgetRevision();
  if (budgetsCache && budgetsCacheRevision === requestedRevision) return budgetsCache;
  if (budgetsRefresh?.revision === requestedRevision) return budgetsRefresh.promise;

  const refresh = (async () => {
    while (true) {
      const startRevision = getBudgetRevision();
      const rows = await listBudgets();
      const endRevision = getBudgetRevision();
      if (startRevision !== endRevision) continue;
      budgetsCache = rows;
      budgetsCacheRevision = endRevision;
      return rows;
    }
  })();
  const entry = { revision: requestedRevision, promise: refresh };
  budgetsRefresh = entry;
  try {
    return await refresh;
  } finally {
    if (budgetsRefresh === entry) budgetsRefresh = undefined;
  }
}
