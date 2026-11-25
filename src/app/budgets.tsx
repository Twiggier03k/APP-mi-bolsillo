import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '@/constants/theme';
import { Budget, deleteBudget, listBudgets, listTransactions, Transaction } from '@/database';
import { money, Page, Panel, Title, ui } from '@/components/finance-ui';

export default function Budgets() {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const refresh = useCallback(() => {
    listBudgets().then(setBudgets).catch(() => {});
    listTransactions().then(setTransactions).catch(() => {});
  }, []);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const date = new Date();
  const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  const monthName = date.toLocaleDateString('es-MX', { month: 'long' });
  const rows = budgets.filter(budget => budget.month === month);
  const totalLimit = rows.reduce((sum, budget) => sum + budget.limit_amount, 0);
  const totalSpent = rows.reduce((sum, budget) => sum + transactions
    .filter(item => item.type === 'expense' && item.category === budget.category && item.date.startsWith(month))
    .reduce((subtotal, item) => subtotal + item.amount, 0), 0);
  const remaining = Math.max(0, totalLimit - totalSpent);
  const totalProgress = totalLimit ? Math.min(100, totalSpent / totalLimit * 100) : 0;
  const remove = (budget: Budget) => Alert.alert('Eliminar presupuesto', `¿Eliminar el límite de ${budget.category}?`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: () => deleteBudget(budget.id).then(refresh) },
  ]);

  return <Page>
    <Title right={<Pressable accessibilityRole="button" accessibilityLabel="Crear presupuesto" style={styles.add} onPress={() => router.push('/budget/new')}><MaterialCommunityIcons name="plus" size={20} color="#111" /></Pressable>}>Presupuestos</Title>
    <View style={styles.highlight}>
      <Text style={styles.highlightSmall}>Límite mensual · {monthName.charAt(0).toUpperCase() + monthName.slice(1)}</Text>
      <View style={styles.totalRow}><Text style={styles.highlightAmount}>{money(totalSpent)}</Text><Text style={styles.highlightSmall}>de {money(totalLimit)}</Text></View>
      <View style={styles.track}><View style={[styles.totalBar, { width: `${totalProgress}%` }]} /></View>
      <Text style={styles.highlightSmall}>{rows.length ? `Te quedan ${money(remaining)} este mes` : 'Crea un presupuesto para controlar tus gastos'}</Text>
    </View>
    {rows.length === 0
      ? <Panel><Text style={ui.muted}>Todavía no hay presupuestos para este mes. Crea uno para empezar.</Text></Panel>
      : rows.map(budget => {
        const spent = transactions.filter(item => item.type === 'expense' && item.category === budget.category && item.date.startsWith(month)).reduce((sum, item) => sum + item.amount, 0);
        const progress = spent / budget.limit_amount;
        const color = progress >= 1 ? C.coral : progress >= 0.7 ? C.warning : C.cyan;
        return <Pressable key={budget.id} accessibilityRole="button" accessibilityHint="Mantén presionado para eliminar" onLongPress={() => remove(budget)}>
          <Panel style={styles.budgetCard}>
            <View style={styles.row}><Text style={styles.name}>{budget.category}</Text><Text style={styles.muted}>{money(spent)} / {money(budget.limit_amount)}</Text></View>
            <View style={styles.track}><View style={[styles.bar, { width: `${Math.min(100, progress * 100)}%`, backgroundColor: color }]} /></View>
            <Text style={styles.muted}>{progress >= 1 ? 'Presupuesto excedido' : `Te quedan ${money(Math.max(0, budget.limit_amount - spent))} este mes`}</Text>
          </Panel>
        </Pressable>;
      })}
  </Page>;
}

const styles = StyleSheet.create({
  add: { width: 29, height: 29, borderRadius: 15, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' },
  highlight: { backgroundColor: C.lime, borderRadius: 15, padding: 14, gap: 7 },
  highlightSmall: { color: '#111111', fontSize: 10, fontWeight: '600' },
  totalRow: { flexDirection: 'row', alignItems: 'baseline', gap: 7 },
  highlightAmount: { color: '#090909', fontSize: 26, fontWeight: '900', letterSpacing: -0.5 },
  track: { height: 6, backgroundColor: '#333333', borderRadius: 4, marginVertical: 6, overflow: 'hidden' },
  totalBar: { height: 6, borderRadius: 4, backgroundColor: '#111111' },
  budgetCard: { borderRadius: 14, padding: 15, minHeight: 96, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 },
  name: { color: C.text, fontSize: 15, fontWeight: '600' },
  muted: { color: C.muted, fontSize: 12 },
  bar: { height: 5, borderRadius: 3 },
});
