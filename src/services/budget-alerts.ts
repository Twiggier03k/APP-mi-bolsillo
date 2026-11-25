import { Alert } from 'react-native';
import { Budget, claimBudgetAlert, Transaction } from '@/database';
import { showBudgetNotification } from '@/services/notifications';
import { createAppNotification } from '@/services/app-notifications';
import { money } from '@/components/finance-ui';

async function notify(title: string, body: string) {
  try { await createAppNotification(title, body); } catch { /* Keep the system notification available if local storage fails. */ }
  const shown = await showBudgetNotification(title, body);
  if (!shown) Alert.alert(title, body);
}

export async function checkBudgetAlerts(budgets: Budget[], transactions: Transaction[], formatAmount: (amount: number) => string = money) {
  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  for (const budget of budgets) {
    if (budget.month !== month || budget.limit_amount <= 0) continue;
    const spent = transactions
      .filter(item => item.type === 'expense' && item.category === budget.category && item.date.startsWith(month))
      .reduce((sum, item) => sum + item.amount, 0);
    const ratio = spent / budget.limit_amount;
    if (ratio < 0.8) continue;

    if (ratio >= 1) {
      await claimBudgetAlert(budget.id, month, 80);
      if (await claimBudgetAlert(budget.id, month, 100)) {
        await notify(`Presupuesto excedido: ${budget.category}`, `Llevas ${formatAmount(spent)} de ${formatAmount(budget.limit_amount)} este mes.`);
      }
    } else if (await claimBudgetAlert(budget.id, month, 80)) {
      await notify(`Presupuesto al 80%: ${budget.category}`, `Has usado ${formatAmount(spent)} de ${formatAmount(budget.limit_amount)}. Te quedan ${formatAmount(budget.limit_amount - spent)}.`);
    }
  }
}
