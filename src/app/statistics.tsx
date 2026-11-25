import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '@/constants/theme';
import { listTransactions, Transaction } from '@/database';
import { money, Page, Panel, Title, ui } from '@/components/finance-ui';

const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

export default function Statistics() {
  const [rows, setRows] = useState<Transaction[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  useFocusEffect(useCallback(() => { listTransactions().then(setRows).catch(() => {}); }, []));

  const key = monthKey(selectedMonth);
  const current = rows.filter(t => t.date.startsWith(key));
  const income = current.filter(t => t.type === 'income').reduce((a, t) => a + t.amount, 0);
  const expense = current.filter(t => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
  const chart = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() - 5 + i, 1);
    const keyForMonth = monthKey(date);
    const records = rows.filter(t => t.date.startsWith(keyForMonth));
    return {
      label: date.toLocaleDateString('es-MX', { month: 'short' }),
      income: records.filter(t => t.type === 'income').reduce((a, t) => a + t.amount, 0),
      expense: records.filter(t => t.type === 'expense').reduce((a, t) => a + t.amount, 0),
    };
  });
  const max = Math.max(1, ...chart.flatMap(item => [item.income, item.expense]));
  const categoryTotals = new Map<string, number>();
  current.filter(t => t.type === 'expense').forEach(t => categoryTotals.set(t.category, (categoryTotals.get(t.category) ?? 0) + t.amount));
  const categories = [...categoryTotals.entries()].sort((a, b) => b[1] - a[1]);
  const changeMonth = (amount: number) => setSelectedMonth(date => new Date(date.getFullYear(), date.getMonth() + amount, 1));

  return <Page>
    <Title>Estadísticas</Title>
    <Panel style={styles.period}>
      <Pressable accessibilityRole="button" accessibilityLabel="Mes anterior" hitSlop={8} onPress={() => changeMonth(-1)}><MaterialCommunityIcons name="chevron-left" size={22} color={C.lime} /></Pressable>
      <Text style={ui.text}>{selectedMonth.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Mes siguiente" hitSlop={8} onPress={() => changeMonth(1)}><MaterialCommunityIcons name="chevron-right" size={22} color={C.lime} /></Pressable>
    </Panel>
    <View style={styles.summary}>
      <Panel style={styles.summaryCard}><Text style={ui.muted}>Ingresos</Text><Text style={styles.income}>{money(income)}</Text></Panel>
      <Panel style={styles.summaryCard}><Text style={ui.muted}>Gastos</Text><Text style={styles.expense}>{money(expense)}</Text></Panel>
    </View>
    <Panel>
      <View style={styles.chartHead}><Text style={ui.text}>Últimos 6 meses</Text><View style={styles.legend}><View style={[styles.legendDot, { backgroundColor: C.lime }]} /><Text style={styles.legendText}>Ingresos</Text><View style={[styles.legendDot, { backgroundColor: C.cyan }]} /><Text style={styles.legendText}>Gastos</Text></View></View>
      <View style={styles.chart}>{chart.map((item, index) => <View key={`${item.label}-${index}`} style={styles.group}><View style={styles.bars}><View style={[styles.bar, { height: item.income ? Math.max(4, 100 * item.income / max) : 0, backgroundColor: C.lime }]} /><View style={[styles.bar, { height: item.expense ? Math.max(4, 100 * item.expense / max) : 0, backgroundColor: C.cyan }]} /></View><Text style={styles.month}>{item.label}</Text></View>)}</View>
    </Panel>
    <Panel>
      <Text style={ui.text}>Gastos por categoría</Text>
      {categories.length === 0
        ? <Text style={[ui.muted, { marginTop: 15 }]}>Aún no hay gastos registrados en este periodo.</Text>
        : categories.map(([name, amount], index) => <View key={name} style={styles.category}><View style={styles.catRow}><Text style={ui.text}>{name}</Text><Text style={ui.muted}>{money(amount)} · {expense ? Math.round(amount / expense * 100) : 0}%</Text></View><View style={styles.track}><View style={[styles.fill, { width: `${expense ? amount / expense * 100 : 0}%`, backgroundColor: index % 2 === 0 ? C.cyan : C.lime }]} /></View></View>)}
    </Panel>
    <Panel><Text style={ui.text}>Balance del mes</Text><Text style={[styles.monthBalance, { color: income - expense >= 0 ? C.green : C.coral }]}>{money(income - expense)}</Text></Panel>
  </Page>;
}

const styles = StyleSheet.create({
  period: { height: 68, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  summary: { flexDirection: 'row', gap: 10 }, summaryCard: { flex: 1, padding: 15, gap: 8 }, income: { color: C.lime, fontWeight: '800', fontSize: 14 }, expense: { color: C.coral, fontWeight: '800', fontSize: 14 },
  chartHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }, legend: { flexDirection: 'row', alignItems: 'center', gap: 4 }, legendDot: { width: 6, height: 6, borderRadius: 3, marginLeft: 3 }, legendText: { color: C.muted, fontSize: 11 },
  chart: { height: 150, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', paddingTop: 15 }, group: { alignItems: 'center', gap: 8, flex: 1 }, bars: { height: 108, flexDirection: 'row', alignItems: 'flex-end', gap: 3 }, bar: { width: 8, minHeight: 0, borderTopLeftRadius: 5, borderTopRightRadius: 5 }, month: { fontSize: 12, color: C.muted, textTransform: 'capitalize' },
  category: { marginTop: 18 }, catRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 }, track: { height: 5, borderRadius: 4, backgroundColor: C.raised, marginTop: 8 }, fill: { height: 5, borderRadius: 4, backgroundColor: C.lime }, monthBalance: { fontSize: 22, fontWeight: '800', marginTop: 8, letterSpacing: -0.4 },
});
