import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { C } from '@/constants/theme';
import { Transaction } from '@/database';
import { getTransactionsCache, refreshTransactionsCache } from '@/services/data-cache';
import { Page, Panel, Title, ui } from '@/components/finance-ui';
import { useCurrency } from '@/services/currency-context';
import { PagerTabActiveContext } from '@/components/pager-context';

const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

export default function Statistics() {
  const { formatBase } = useCurrency();
  const active = useContext(PagerTabActiveContext);
  const [rows, setRows] = useState<Transaction[]>(getTransactionsCache);
  const [selectedMonth, setSelectedMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const refresh = useCallback(() => { refreshTransactionsCache().then(setRows).catch(() => {}); }, []);
  useFocusEffect(refresh);
  useEffect(() => { if (active) refresh(); }, [active, refresh]);

  const key = monthKey(selectedMonth);
  const { income, expense, chart, categories } = useMemo(() => {
    const monthlyTotals = new Map<string, { income: number; expense: number }>();
    const categoryTotals = new Map<string, number>();
    let income = 0;
    let expense = 0;
    for (const transaction of rows) {
      const transactionMonth = transaction.date.slice(0, 7);
      let total = monthlyTotals.get(transactionMonth);
      if (!total) {
        total = { income: 0, expense: 0 };
        monthlyTotals.set(transactionMonth, total);
      }
      if (transaction.type === 'income') total.income += transaction.amount;
      else total.expense += transaction.amount;
      if (transactionMonth !== key) continue;
      if (transaction.type === 'income') income += transaction.amount;
      else {
        expense += transaction.amount;
        categoryTotals.set(transaction.category, (categoryTotals.get(transaction.category) ?? 0) + transaction.amount);
      }
    }
    const chart = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() - 5 + index, 1);
      const total = monthlyTotals.get(monthKey(date));
      return {
        label: date.toLocaleDateString('es-MX', { month: 'short' }),
        income: total?.income ?? 0,
        expense: total?.expense ?? 0,
      };
    });
    const categories = [...categoryTotals.entries()].sort((a, b) => b[1] - a[1]);
    return { income, expense, chart, categories };
  }, [key, rows, selectedMonth]);
  const max = Math.max(1, ...chart.flatMap(item => [item.income, item.expense]));
  const changeMonth = (amount: number) => setSelectedMonth(date => new Date(date.getFullYear(), date.getMonth() + amount, 1));

  return <Page>
    <Title>Estadísticas</Title>
    <Panel style={styles.period}>
      <Pressable accessibilityRole="button" accessibilityLabel="Mes anterior" hitSlop={8} onPress={() => changeMonth(-1)}><MaterialCommunityIcons name="chevron-left" size={22} color={C.lime} /></Pressable>
      <Text style={ui.text}>{selectedMonth.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Mes siguiente" hitSlop={8} onPress={() => changeMonth(1)}><MaterialCommunityIcons name="chevron-right" size={22} color={C.lime} /></Pressable>
    </Panel>
    <View style={styles.summary}>
      <Panel style={styles.summaryCard}><Text style={ui.muted}>Ingresos</Text><Text style={styles.income}>{formatBase(income)}</Text></Panel>
      <Panel style={styles.summaryCard}><Text style={ui.muted}>Gastos</Text><Text style={styles.expense}>{formatBase(expense)}</Text></Panel>
    </View>
    <Panel>
      <View style={styles.chartHead}><Text style={ui.text}>Últimos 6 meses</Text><View style={styles.legend}><View style={[styles.legendDot, { backgroundColor: C.lime }]} /><Text style={styles.legendText}>Ingresos</Text><View style={[styles.legendDot, { backgroundColor: C.cyan }]} /><Text style={styles.legendText}>Gastos</Text></View></View>
      <View style={styles.chart}>{chart.map((item, index) => <View key={`${item.label}-${index}`} style={styles.group}><View style={styles.bars}><GrowingBar active={active} target={item.income ? Math.max(4, 100 * item.income / max) : 0} delay={index * 90} color={C.lime}/><GrowingBar active={active} target={item.expense ? Math.max(4, 100 * item.expense / max) : 0} delay={index * 90 + 35} color={C.cyan}/></View><Text style={styles.month}>{item.label}</Text></View>)}</View>
    </Panel>
    <Panel>
      <Text style={ui.text}>Gastos por categoría</Text>
      {categories.length === 0
        ? <Text style={[ui.muted, { marginTop: 15 }]}>Aún no hay gastos registrados en este periodo.</Text>
        : categories.map(([name, amount], index) => <View key={name} style={styles.category}><View style={styles.catRow}><Text style={ui.text}>{name}</Text><Text style={ui.muted}>{formatBase(amount)} · {expense ? Math.round(amount / expense * 100) : 0}%</Text></View><View style={styles.track}><GrowingLine active={active} target={expense ? amount / expense * 100 : 0} delay={index * 75} color={index % 2 === 0 ? C.cyan : C.lime}/></View></View>)}
    </Panel>
    <Panel><Text style={ui.text}>Balance del mes</Text><Text style={[styles.monthBalance, { color: income - expense >= 0 ? C.green : C.coral }]}>{formatBase(income - expense)}</Text></Panel>
  </Page>;
}

function GrowingBar({ active, target, delay, color }: { active: boolean; target: number; delay: number; color: string }) {
  const height = useSharedValue(0);
  useEffect(() => {
    if (!active) { height.set(0); return; }
    height.set(0);
    height.set(withDelay(delay, withTiming(target, { duration: 560, easing: Easing.out(Easing.cubic) })));
  }, [active, delay, height, target]);
  const animatedStyle = useAnimatedStyle(() => ({ height: height.get() }));
  return <Animated.View style={[styles.bar, { backgroundColor: color }, animatedStyle]} />;
}

function GrowingLine({ active, target, delay, color }: { active: boolean; target: number; delay: number; color: string }) {
  const width = useSharedValue(0);
  useEffect(() => {
    if (!active) { width.set(0); return; }
    width.set(0);
    width.set(withDelay(delay, withTiming(Math.min(100, target), { duration: 620, easing: Easing.out(Easing.cubic) })));
  }, [active, delay, target, width]);
  const animatedStyle = useAnimatedStyle(() => ({ width: `${width.get()}%` }));
  return <Animated.View style={[styles.fill, { backgroundColor: color }, animatedStyle]} />;
}

const styles = StyleSheet.create({
  period: { height: 68, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  summary: { flexDirection: 'row', gap: 10 }, summaryCard: { flex: 1, padding: 15, gap: 8 }, income: { color: C.lime, fontWeight: '800', fontSize: 14 }, expense: { color: C.coral, fontWeight: '800', fontSize: 14 },
  chartHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }, legend: { flexDirection: 'row', alignItems: 'center', gap: 4 }, legendDot: { width: 6, height: 6, borderRadius: 3, marginLeft: 3 }, legendText: { color: C.muted, fontSize: 11 },
  chart: { height: 150, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', paddingTop: 15 }, group: { alignItems: 'center', gap: 8, flex: 1 }, bars: { height: 108, flexDirection: 'row', alignItems: 'flex-end', gap: 3 }, bar: { width: 8, minHeight: 0, borderTopLeftRadius: 5, borderTopRightRadius: 5 }, month: { fontSize: 12, color: C.muted, textTransform: 'capitalize' },
  category: { marginTop: 18 }, catRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 }, track: { height: 5, borderRadius: 4, backgroundColor: C.raised, marginTop: 8 }, fill: { height: 5, borderRadius: 4, backgroundColor: C.lime }, monthBalance: { fontSize: 22, fontWeight: '800', marginTop: 8, letterSpacing: -0.4 },
});
