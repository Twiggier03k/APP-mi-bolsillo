import * as SQLite from 'expo-sqlite';

export type Kind = 'income' | 'expense';
export type Transaction = { id: number; type: Kind; amount: number; original_amount: number; currency: string; category: string; description: string; date: string; deleted_at: string | null };
export type Budget = { id: number; category: string; limit_amount: number; month: string };
export type RecurringTransaction = { id: number; type: Kind; amount: number; original_amount: number; currency: string; category: string; description: string; start_date: string; active: number };
export type Category = { id: number; name: string; kind: Kind; is_default: number; active: number };
export type ExchangeRate = { currency: string; rate: number; date: string };
export type AppNotification = { id: number; title: string; body: string; created_at: string; read_at: string | null };
export const DEFAULT_CATEGORIES: Record<Kind, string[]> = {
  expense: ['Comida', 'Transporte', 'Salud', 'Ocio', 'Hogar', 'Educación', 'Mascotas', 'Ropa', 'Suscripciones', 'Servicios', 'Deudas', 'Otros'],
  income: ['Salario', 'Freelance', 'Ventas', 'Regalos', 'Otros'],
};
const SCHEMA_VERSION = 2;
let dbPromise: Promise<SQLite.SQLiteDatabase> | undefined;
let transactionRevision = 0;
let budgetRevision = 0;

export function getTransactionRevision() {
  return transactionRevision;
}

export function getBudgetRevision() {
  return budgetRevision;
}

// The default categories are repaired when missing, exactly like the previous
// unconditional upserts, but without issuing 17 writes on every launch.
async function ensureDefaultCategories(database: SQLite.SQLiteDatabase) {
  const rows = await database.getAllAsync<{ name: string; kind: string; active: number }>('SELECT name,kind,active FROM categories WHERE is_default=1');
  const present = new Set(rows.filter(row => row.active === 1).map(row => `${row.kind}:${row.name}`));
  const missing: [string, Kind][] = [];
  for (const kind of ['expense', 'income'] as const) {
    for (const name of DEFAULT_CATEGORIES[kind]) {
      if (!present.has(`${kind}:${name}`)) missing.push([name, kind]);
    }
  }
  if (missing.length === 0) return;
  for (const [name, kind] of missing) {
    await database.runAsync('INSERT INTO categories(name,kind,is_default) VALUES(?,?,1) ON CONFLICT(name,kind) DO UPDATE SET is_default=1,active=1', name, kind);
  }
}

async function migrate(database: SQLite.SQLiteDatabase) {
  // Journal mode cannot be changed from inside a transaction.
  await database.execAsync('PRAGMA journal_mode = WAL;');
  await database.withTransactionAsync(async () => {
    const versionRow = await database.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    const version = versionRow?.user_version ?? 0;
    if (version >= SCHEMA_VERSION) {
      await ensureDefaultCategories(database);
      await database.runAsync("INSERT OR IGNORE INTO exchange_rates(currency,rate,date) VALUES('MXN',1,'')");
      return;
    }

    await database.execAsync(`CREATE TABLE IF NOT EXISTS transactions (id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT NOT NULL, amount INTEGER NOT NULL, category TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', date TEXT NOT NULL, recurring_id INTEGER, recurring_month TEXT, deleted_at TEXT, currency TEXT NOT NULL DEFAULT 'MXN', original_amount INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS recurring_transactions (id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT NOT NULL, amount INTEGER NOT NULL, category TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', start_date TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, currency TEXT NOT NULL DEFAULT 'MXN', original_amount INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS recurring_occurrences (recurring_id INTEGER NOT NULL, month TEXT NOT NULL, transaction_id INTEGER NOT NULL, UNIQUE(recurring_id, month));
      CREATE TABLE IF NOT EXISTS budget_alerts (budget_id INTEGER NOT NULL, month TEXT NOT NULL, threshold INTEGER NOT NULL, notified_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(budget_id, month, threshold));
      CREATE TABLE IF NOT EXISTS budgets (id INTEGER PRIMARY KEY AUTOINCREMENT, category TEXT NOT NULL, limit_amount INTEGER NOT NULL, month TEXT NOT NULL, UNIQUE(category, month));
      CREATE TABLE IF NOT EXISTS categories (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, kind TEXT NOT NULL, is_default INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1, UNIQUE(name, kind));
      CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS app_notifications (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL, read_at TEXT);
      CREATE TABLE IF NOT EXISTS exchange_rates (currency TEXT PRIMARY KEY, rate REAL NOT NULL, date TEXT NOT NULL);`);

    const columns = await database.getAllAsync<{ name: string }>('PRAGMA table_info(transactions)');
    for (const [column, definition] of [
      ['recurring_id', 'ALTER TABLE transactions ADD COLUMN recurring_id INTEGER'],
      ['recurring_month', 'ALTER TABLE transactions ADD COLUMN recurring_month TEXT'],
      ['deleted_at', 'ALTER TABLE transactions ADD COLUMN deleted_at TEXT'],
      ['currency', "ALTER TABLE transactions ADD COLUMN currency TEXT NOT NULL DEFAULT 'MXN'"],
      ['original_amount', 'ALTER TABLE transactions ADD COLUMN original_amount INTEGER NOT NULL DEFAULT 0'],
    ] as const) {
      if (!columns.some(item => item.name === column)) await database.execAsync(definition);
    }
    const recurringColumns = await database.getAllAsync<{ name: string }>('PRAGMA table_info(recurring_transactions)');
    for (const [column, definition] of [
      ['currency', "ALTER TABLE recurring_transactions ADD COLUMN currency TEXT NOT NULL DEFAULT 'MXN'"],
      ['original_amount', 'ALTER TABLE recurring_transactions ADD COLUMN original_amount INTEGER NOT NULL DEFAULT 0'],
    ] as const) {
      if (!recurringColumns.some(item => item.name === column)) await database.execAsync(definition);
    }

    // Schema-level unique index (not a versioned step): it must exist for the
    // recurring sync's INSERT OR IGNORE to keep working.
    await database.execAsync('CREATE UNIQUE INDEX IF NOT EXISTS transactions_recurring_month ON transactions(recurring_id, recurring_month) WHERE recurring_id IS NOT NULL');

    // Versioned, additive migrations. Each step runs once; a fresh install
    // starts at 0 and applies every step, an existing install only applies the
    // ones it is missing. No step drops data; v1 retains the established
    // one-time original_amount backfill and v2 only adds indexes.
    // v1: original_amount was introduced; seed it from amount exactly once.
    // On later launches original_amount is user data and a legitimate zero must
    // never be replaced by amount.
    if (version < 1) {
      await database.execAsync('UPDATE transactions SET original_amount=amount WHERE original_amount=0 AND amount<>0');
      await database.execAsync('UPDATE recurring_transactions SET original_amount=amount WHERE original_amount=0 AND amount<>0');
      await database.execAsync('PRAGMA user_version = 1');
    }

    // v2: indexes for the two hot reads. Partial indexes keep the write cost on
    // rows that actually match each query.
    if (version < 2) {
      await database.execAsync('CREATE INDEX IF NOT EXISTS transactions_active_date ON transactions(date DESC, id DESC) WHERE deleted_at IS NULL');
      await database.execAsync('CREATE INDEX IF NOT EXISTS transactions_deleted_date ON transactions(deleted_at DESC, id DESC) WHERE deleted_at IS NOT NULL');
      await database.execAsync('PRAGMA user_version = 2');
    }

    await ensureDefaultCategories(database);
    await database.runAsync("INSERT OR IGNORE INTO exchange_rates(currency,rate,date) VALUES('MXN',1,'')");
  });
}

async function db() {
  if (!dbPromise) dbPromise = (async () => {
    const database = await SQLite.openDatabaseAsync('mi-bolsillo.db');
    await migrate(database);
    return database;
  })();
  return dbPromise;
}
const dateAtMonth = (year: number, month: number, day: number) => `${year}-${String(month + 1).padStart(2, '0')}-${String(Math.min(day, new Date(year, month + 1, 0).getDate())).padStart(2, '0')}`;
const currencyDigitsCache = new Map<string, number>();
function currencyDigits(currency: string) {
  let digits = currencyDigitsCache.get(currency);
  if (digits === undefined) {
    digits = new Intl.NumberFormat('es-MX', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
    currencyDigitsCache.set(currency, digits);
  }
  return digits;
}
let recurringSync: Promise<void> | undefined;
let recurringSyncDay: string | undefined;
let recurringSyncGeneration = 0;
function startRecurringSync(database: SQLite.SQLiteDatabase, current: Date, dayKey: string) {
  const generation = recurringSyncGeneration;
  const attempt = syncRecurringTransactionsOnce(database, current);
  recurringSync = attempt;
  void attempt.then(
    () => { if (generation === recurringSyncGeneration) recurringSyncDay = dayKey; },
    () => { if (generation === recurringSyncGeneration) recurringSyncDay = undefined; },
  ).finally(() => { if (recurringSync === attempt) recurringSync = undefined; });
  return attempt;
}

async function syncRecurringTransactions(database: SQLite.SQLiteDatabase) {
  const today = new Date();
  const dayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  if (recurringSyncDay === dayKey) return;
  // One attempt per call, shared by concurrent callers. A rejected attempt
  // leaves the day unset and propagates the error so the next refresh retries.
  const pending = recurringSync ?? startRecurringSync(database, today, dayKey);
  await pending;
}
async function syncRecurringTransactionsOnce(database: SQLite.SQLiteDatabase, current: Date) {
  const throughMonth = current.getFullYear() * 12 + current.getMonth();
  const rules = await database.getAllAsync<RecurringTransaction>('SELECT * FROM recurring_transactions WHERE active=1');
  if (rules.length === 0) return;
  const [savedRates, existingOccurrences] = await Promise.all([
    database.getAllAsync<{ currency: string; rate: number }>('SELECT currency,rate FROM exchange_rates'),
    database.getAllAsync<{ recurring_id: number; month: string }>('SELECT o.recurring_id,o.month FROM recurring_occurrences o INNER JOIN recurring_transactions r ON r.id=o.recurring_id WHERE r.active=1'),
  ]);
  const rates = new Map(savedRates.map(item => [item.currency, item.rate]));
  const occurrenceKeys = new Set(existingOccurrences.map(item => `${item.recurring_id}:${item.month}`));
  let insertedTransaction = false;
  await database.withTransactionAsync(async () => {
    for (const rule of rules) {
      const start = new Date(`${rule.start_date}T00:00:00`);
      const firstMonth = start.getFullYear() * 12 + start.getMonth();
      const firstDay = start.getDate();
      const currencyRate = rule.currency === 'MXN' ? undefined : rates.get(rule.currency);
      const fractionalDigits = currencyDigits(rule.currency);
      const recurringAmount = currencyRate && currencyRate > 0
        ? Math.round((rule.original_amount / (10 ** fractionalDigits)) / currencyRate * 100)
        : rule.amount;
      for (let index = firstMonth; index <= throughMonth; index++) {
        const year = Math.floor(index / 12);
        const month = index % 12;
        const occurrenceMonth = `${year}-${String(month + 1).padStart(2, '0')}`;
        const date = dateAtMonth(year, month, firstDay);
        if (date > `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(current.getDate()).padStart(2, '0')}`) continue;
        const occurrenceKey = `${rule.id}:${occurrenceMonth}`;
        if (occurrenceKeys.has(occurrenceKey)) continue;
        const result = await database.runAsync('INSERT OR IGNORE INTO transactions(type,amount,category,description,date,recurring_id,recurring_month,currency,original_amount) VALUES(?,?,?,?,?,?,?,?,?)', rule.type, recurringAmount, rule.category, rule.description, date, rule.id, occurrenceMonth, rule.currency, rule.original_amount);
        if (result.changes) insertedTransaction = true;
        const insertedId = result.changes ? result.lastInsertRowId : await database.getFirstAsync<{ id: number }>('SELECT id FROM transactions WHERE recurring_id=? AND recurring_month=?', rule.id, occurrenceMonth).then(row => row?.id ?? 0);
        if (insertedId) {
          await database.runAsync('INSERT OR IGNORE INTO recurring_occurrences(recurring_id,month,transaction_id) VALUES(?,?,?)', rule.id, occurrenceMonth, insertedId);
          occurrenceKeys.add(occurrenceKey);
        }
      }
    }
  });
  if (insertedTransaction) transactionRevision += 1;
}
export async function listTransactions() {
  const database = await db();
  await syncRecurringTransactions(database);
  return (await database.getAllAsync<Transaction>('SELECT * FROM transactions WHERE deleted_at IS NULL ORDER BY date DESC, id DESC')) as Transaction[];
}
export async function getTransaction(id: number) {
  // Same visibility rule the edit form had when it scanned listTransactions().
  const database = await db();
  await syncRecurringTransactions(database);
  // A scan-and-compare returned no row for NaN, Infinity, or fractional IDs;
  // avoid passing those invalid bindings to SQLite.
  if (!Number.isSafeInteger(id)) return undefined;
  return (await database.getFirstAsync<Transaction>('SELECT * FROM transactions WHERE id=? AND deleted_at IS NULL', id)) as Transaction | undefined;
}
export async function saveTransaction(value: Omit<Transaction, 'id' | 'deleted_at'>, id?: number) {
  const database = await db();
  if (id) await database.runAsync('UPDATE transactions SET type=?, amount=?, original_amount=?, currency=?, category=?, description=?, date=? WHERE id=?', value.type, value.amount, value.original_amount, value.currency, value.category, value.description, value.date, id);
  else await database.runAsync('INSERT INTO transactions(type,amount,original_amount,currency,category,description,date) VALUES(?,?,?,?,?,?,?)', value.type, value.amount, value.original_amount, value.currency, value.category, value.description, value.date);
  transactionRevision += 1;
}
export async function softDeleteTransaction(id: number) {
  const result = await (await db()).runAsync('UPDATE transactions SET deleted_at=? WHERE id=?', new Date().toISOString(), id);
  if (result.changes) transactionRevision += 1;
}
export async function listTrash() { return (await (await db()).getAllAsync<Transaction>('SELECT * FROM transactions WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC, id DESC')) as Transaction[]; }
export async function restoreTransaction(id: number) {
  const result = await (await db()).runAsync('UPDATE transactions SET deleted_at=NULL WHERE id=?', id);
  if (result.changes) transactionRevision += 1;
}
export async function purgeTransaction(id: number) {
  const result = await (await db()).runAsync('DELETE FROM transactions WHERE id=?', id);
  if (result.changes) transactionRevision += 1;
}
export async function listBudgets() { return (await (await db()).getAllAsync<Budget>('SELECT * FROM budgets ORDER BY category')) as Budget[]; }
export async function claimBudgetAlert(budgetId: number, month: string, threshold: 80 | 100) {
  const result = await (await db()).runAsync('INSERT OR IGNORE INTO budget_alerts(budget_id,month,threshold) VALUES(?,?,?)', budgetId, month, threshold);
  return result.changes > 0;
}
export async function insertAppNotification(title: string, body: string) {
  const created_at = new Date().toISOString();
  const result = await (await db()).runAsync('INSERT INTO app_notifications(title,body,created_at) VALUES(?,?,?)', title, body, created_at);
  return { id: result.lastInsertRowId, title, body, created_at, read_at: null } satisfies AppNotification;
}
export async function listAppNotifications() {
  return (await (await db()).getAllAsync<AppNotification>('SELECT * FROM app_notifications ORDER BY created_at DESC, id DESC')) as AppNotification[];
}
export async function countUnreadAppNotifications() {
  const row = await (await db()).getFirstAsync<{ count: number }>('SELECT COUNT(*) AS count FROM app_notifications WHERE read_at IS NULL');
  return row?.count ?? 0;
}
export async function markAppNotificationsRead() {
  await (await db()).runAsync('UPDATE app_notifications SET read_at=? WHERE read_at IS NULL', new Date().toISOString());
}
export async function saveBudget(value: Omit<Budget, 'id'>, id?: number) {
  const database = await db();
  if (id) await database.runAsync('UPDATE budgets SET category=?, limit_amount=?, month=? WHERE id=?', value.category, value.limit_amount, value.month, id);
  else await database.runAsync('INSERT INTO budgets(category,limit_amount,month) VALUES(?,?,?)', value.category, value.limit_amount, value.month);
  budgetRevision += 1;
}
export async function deleteBudget(id: number) {
  const result = await (await db()).runAsync('DELETE FROM budgets WHERE id=?', id);
  if (result.changes) budgetRevision += 1;
}
export async function saveRecurringTransaction(value: Omit<RecurringTransaction, 'id' | 'active'>) {
  await (await db()).runAsync('INSERT INTO recurring_transactions(type,amount,original_amount,currency,category,description,start_date) VALUES(?,?,?,?,?,?,?)', value.type, value.amount, value.original_amount, value.currency, value.category, value.description, value.start_date);
  transactionRevision += 1;
  recurringSyncGeneration += 1;
  recurringSyncDay = undefined;
  recurringSync = undefined;
}
export async function listRecurringTransactions() {
  return (await (await db()).getAllAsync<RecurringTransaction>('SELECT * FROM recurring_transactions WHERE active=1 ORDER BY start_date DESC, id DESC')) as RecurringTransaction[];
}
export async function stopRecurringTransaction(id: number) {
  await (await db()).runAsync('UPDATE recurring_transactions SET active=0 WHERE id=?', id);
}
export async function listCategories(kind: Kind) {
  return (await (await db()).getAllAsync<Category>('SELECT * FROM categories WHERE kind=? AND active=1 ORDER BY is_default DESC, name COLLATE NOCASE', kind)) as Category[];
}
export async function addCategory(name: string, kind: Kind) {
  const trimmed = name.trim();
  if (!trimmed) throw new Error('La categoría necesita un nombre.');
  const database = await db();
  const exists = await database.getFirstAsync<{ id: number }>('SELECT id FROM categories WHERE kind=? AND name=? COLLATE NOCASE', kind, trimmed);
  if (exists) throw new Error('Ya existe una categoría con ese nombre.');
  await database.runAsync('INSERT INTO categories(name,kind,is_default) VALUES(?,?,0)', trimmed, kind);
}
export async function deactivateCategory(id: number) {
  await (await db()).runAsync('UPDATE categories SET active=0 WHERE id=? AND is_default=0', id);
}
export async function getSetting(key: string, fallback: string) {
  const row = await (await db()).getFirstAsync<{ value: string }>('SELECT value FROM app_settings WHERE key=?', key);
  return row?.value ?? fallback;
}
export async function setSetting(key: string, value: string) {
  await (await db()).runAsync('INSERT INTO app_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, value);
}
export async function getExchangeRates() {
  return (await (await db()).getAllAsync<ExchangeRate>('SELECT currency,rate,date FROM exchange_rates ORDER BY currency')) as ExchangeRate[];
}
export async function saveExchangeRates(date: string, rates: Record<string, number>) {
  const database = await db();
  await database.withTransactionAsync(async () => {
    for (const [currency, rate] of Object.entries({ MXN: 1, ...rates })) {
      await database.runAsync('INSERT INTO exchange_rates(currency,rate,date) VALUES(?,?,?) ON CONFLICT(currency) DO UPDATE SET rate=excluded.rate,date=excluded.date', currency, rate, date);
    }
  });
}
