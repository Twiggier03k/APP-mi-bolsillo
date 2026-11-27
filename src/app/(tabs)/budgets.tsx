import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useContext, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '@/constants/theme';
import { Budget, deleteBudget, Transaction } from '@/database';
import { getBudgetsCache, getTransactionsCache, refreshBudgetsCache, refreshTransactionsCache } from '@/services/data-cache';
import { Page, Panel, Title, ui } from '@/components/finance-ui';
import BudgetSummaryCard from '@/components/budget-summary-card';
import { checkBudgetAlerts } from '@/services/budget-alerts';
import { PagerTabActiveContext } from '@/components/pager-context';
import { useCurrency } from '@/services/currency-context';

export default function Budgets() {
  const active = useContext(PagerTabActiveContext);
  const { formatBase } = useCurrency();
  const [budgets, setBudgets] = useState<Budget[]>(getBudgetsCache);
  const [transactions, setTransactions] = useState<Transaction[]>(getTransactionsCache);
  const refresh = useCallback(async () => {
    try {
      const [nextBudgets, nextTransactions] = await Promise.all([refreshBudgetsCache(), refreshTransactionsCache()]);
      setBudgets(nextBudgets);
      setTransactions(nextTransactions);
      await checkBudgetAlerts(nextBudgets, nextTransactions, formatBase);
    } catch { /* Keep the cached view available if a refresh fails. */ }
  }, [formatBase]);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const date = new Date();
  const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  const monthName = date.toLocaleDateString('es-MX', { month: 'long' });
  const rows = useMemo(() => budgets.filter(budget => budget.month === month), [budgets, month]);
  const spentByCategory = useMemo(() => {
    const totals = new Map<string, number>();
    for (const transaction of transactions) {
      if (transaction.type !== 'expense' || !transaction.date.startsWith(month)) continue;
      totals.set(transaction.category, (totals.get(transaction.category) ?? 0) + transaction.amount);
    }
    return totals;
  }, [month, transactions]);
  const totalLimit = rows.reduce((sum, budget) => sum + budget.limit_amount, 0);
  const totalSpent = rows.reduce((sum, budget) => sum + (spentByCategory.get(budget.category) ?? 0), 0);
  const budgetProgress = useMemo(() => rows.map(budget => {
    const spent = spentByCategory.get(budget.category) ?? 0;
    return { budget, spent, ratio: spent / budget.limit_amount };
  }).sort((left, right) => right.ratio - left.ratio), [rows, spentByCategory]);
  const highestBudget = budgetProgress[0];
  const statusMessage = highestBudget
    ? highestBudget.ratio >= 1
      ? `${highestBudget.budget.category}: excedido por ${formatBase(highestBudget.spent - highestBudget.budget.limit_amount)}.`
      : `${highestBudget.budget.category}: ${Math.round(highestBudget.ratio * 100)}% usado · quedan ${formatBase(highestBudget.budget.limit_amount - highestBudget.spent)}.`
    : undefined;
  const remove = (budget: Budget) => Alert.alert('Eliminar presupuesto', `¿Eliminar el límite de ${budget.category}?`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: () => deleteBudget(budget.id).then(refresh) },
  ]);
  const edit = (budget: Budget) => router.push({ pathname: '/budget/new', params: { id: String(budget.id) } });

  return <Page>
    <Title right={<Pressable accessibilityRole="button" accessibilityLabel="Crear presupuesto" style={styles.add} onPress={() => router.push('/budget/new')}><MaterialCommunityIcons name="plus" size={20} color="#111" /></Pressable>}>Presupuestos</Title>
    <BudgetSummaryCard spent={totalSpent} limit={totalLimit} monthName={monthName} hasBudgets={rows.length > 0} active={active} progressRatio={highestBudget?.ratio} message={statusMessage} />
    {rows.length === 0
      ? <Panel><Text style={ui.muted}>Todavía no hay presupuestos para este mes. Crea uno para empezar.</Text></Panel>
      : rows.map(budget => {
        const spent = spentByCategory.get(budget.category) ?? 0;
        const progress = spent / budget.limit_amount;
        const color = progress >= 1 ? C.coral : progress >= 0.8 ? C.warning : C.green;
        return <Panel key={budget.id} style={styles.budgetCard}>
            <View style={styles.row}><Text style={styles.name}>{budget.category}</Text><Text style={styles.muted}>{formatBase(spent)} / {formatBase(budget.limit_amount)}</Text></View>
            <View style={styles.track}><View style={[styles.bar, { width: `${Math.min(100, progress * 100)}%`, backgroundColor: color }]} /></View>
            <View style={styles.cardFooter}><Text style={styles.muted}>{progress >= 1 ? 'Presupuesto excedido' : `Te quedan ${formatBase(Math.max(0, budget.limit_amount - spent))} este mes`}</Text><View style={styles.actions}><Pressable accessibilityRole="button" accessibilityLabel={`Editar límite de ${budget.category}`} onPress={() => edit(budget)} style={styles.action}><MaterialCommunityIcons name="pencil-outline" size={16} color={C.lime}/><Text style={styles.editText}>Editar</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel={`Eliminar límite de ${budget.category}`} onPress={() => remove(budget)} style={styles.action}><MaterialCommunityIcons name="trash-can-outline" size={16} color={C.coral}/><Text style={styles.deleteText}>Eliminar</Text></Pressable></View></View>
          </Panel>;
      })}
  </Page>;
}

const styles = StyleSheet.create({
  add: { width: 29, height: 29, borderRadius: 15, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  budgetCard: { borderRadius: 14, padding: 15, minHeight: 96, justifyContent: 'center' },
  track: { height: 5, borderRadius: 4, backgroundColor: C.raised, marginTop: 12, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 },
  name: { color: C.text, fontSize: 15, fontWeight: '600' },
  muted: { color: C.muted, fontSize: 12 },
  bar: { height: 5, borderRadius: 3 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 9 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 5, paddingHorizontal: 6 },
  editText: { color: C.lime, fontSize: 11, fontWeight: '700' },
  deleteText: { color: C.coral, fontSize: 11, fontWeight: '700' },
});
