import * as SQLite from 'expo-sqlite';

export type Kind = 'income' | 'expense';
export type Transaction = { id: number; type: Kind; amount: number; category: string; description: string; date: string };
export type Budget = { id: number; category: string; limit_amount: number; month: string };
let dbPromise: Promise<SQLite.SQLiteDatabase> | undefined;

async function db() {
  if (!dbPromise) dbPromise = SQLite.openDatabaseAsync('mi-bolsillo.db');
  const database = await dbPromise;
  await database.execAsync(`PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS transactions (id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT NOT NULL, amount INTEGER NOT NULL, category TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', date TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS budgets (id INTEGER PRIMARY KEY AUTOINCREMENT, category TEXT NOT NULL, limit_amount INTEGER NOT NULL, month TEXT NOT NULL, UNIQUE(category, month));`);
  return database;
}
export async function listTransactions() { return (await (await db()).getAllAsync<Transaction>('SELECT * FROM transactions ORDER BY date DESC, id DESC')) as Transaction[]; }
export async function saveTransaction(value: Omit<Transaction, 'id'>, id?: number) {
  const database = await db();
  if (id) await database.runAsync('UPDATE transactions SET type=?, amount=?, category=?, description=?, date=? WHERE id=?', value.type, value.amount, value.category, value.description, value.date, id);
  else await database.runAsync('INSERT INTO transactions(type,amount,category,description,date) VALUES(?,?,?,?,?)', value.type, value.amount, value.category, value.description, value.date);
}
export async function deleteTransaction(id: number) { await (await db()).runAsync('DELETE FROM transactions WHERE id=?', id); }
export async function listBudgets() { return (await (await db()).getAllAsync<Budget>('SELECT * FROM budgets ORDER BY category')) as Budget[]; }
export async function saveBudget(value: Omit<Budget, 'id'>, id?: number) {
  const database = await db();
  if (id) await database.runAsync('UPDATE budgets SET category=?, limit_amount=?, month=? WHERE id=?', value.category, value.limit_amount, value.month, id);
  else await database.runAsync('INSERT INTO budgets(category,limit_amount,month) VALUES(?,?,?)', value.category, value.limit_amount, value.month);
}
export async function deleteBudget(id: number) { await (await db()).runAsync('DELETE FROM budgets WHERE id=?', id); }
