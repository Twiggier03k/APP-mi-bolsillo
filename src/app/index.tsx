import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '@/constants/theme';
import { listBudgets, listTransactions, Transaction, Budget } from '@/database';
import { money, Page, Panel, Title, ui } from '@/components/finance-ui';

export default function HomeScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [summaryPeriod, setSummaryPeriod] = useState<'Día' | 'Semana' | 'Mes'>('Mes');
  const [balanceVisible, setBalanceVisible] = useState(true);
  const refresh = useCallback(() => {
    listTransactions().then(setTransactions).catch(() => {});
    listBudgets().then(setBudgets).catch(() => {});
  }, []);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const now = new Date();
  const localDateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const today = localDateKey(now);
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const weekStartKey = localDateKey(weekStart);
  const monthRows = transactions.filter(t => t.date.startsWith(month));
  const income = monthRows.filter(t => t.type === 'income').reduce((a, t) => a + t.amount, 0);
  const expense = monthRows.filter(t => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
  const balance = transactions.reduce((a, t) => a + (t.type === 'income' ? t.amount : -t.amount), 0);
  const summaryRows = transactions.filter(t => summaryPeriod === 'Día'
    ? t.date === today
    : summaryPeriod === 'Semana'
      ? t.date >= weekStartKey && t.date <= today
      : t.date.startsWith(month));
  const summaryExpense = summaryRows.filter(t => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
  return <Page>
    <View style={styles.balance}>
      <Text style={styles.balanceLabel}>Balance total:</Text>
      <View style={styles.balanceInner}>
        <View style={styles.balanceTop}><Text style={styles.smallLabel}>Saldo actual:</Text><Pressable accessibilityRole="button" accessibilityLabel={balanceVisible ? 'Ocultar saldo' : 'Mostrar saldo'} onPress={() => setBalanceVisible(value => !value)}><MaterialCommunityIcons name={balanceVisible ? 'eye-outline' : 'eye-off-outline'} size={17} color={C.text} /></Pressable></View>
        <Text style={styles.balanceValue}>{balanceVisible ? money(balance) : '••••••'}</Text>
        <View style={styles.totals}>
          <View style={styles.totalItem}><Text style={styles.smallLabel}>Ingresos</Text><Text style={[styles.total, { color: C.green }]}>+ {money(income)}</Text></View>
          <View style={styles.totalItem}><Text style={styles.smallLabel}>Gastos</Text><Text style={[styles.total, { color: C.coral }]}>− {money(expense)}</Text></View>
        </View>
      </View>
    </View>

    <Panel style={styles.summaryPanel}>
      <Pressable style={styles.summaryHeader} onPress={() => router.push('/statistics')}>
        <Text style={styles.summaryTitle}>Resumen:</Text>
        <View style={styles.summaryArrow}><MaterialCommunityIcons name="arrow-right" size={16} color={C.bg} /></View>
      </Pressable>
      <View style={styles.periods}>{(['Día', 'Semana', 'Mes'] as const).map(period => <Pressable key={period} onPress={() => setSummaryPeriod(period)} style={styles.periodButton}><Text style={[styles.periodLabel, summaryPeriod === period && styles.periodLabelActive]}>{period}</Text>{summaryPeriod === period && <View style={styles.periodIndicator} />}</Pressable>)}</View>
      <View style={styles.summaryContent}>
        <View style={styles.summaryRing} />
        <Text style={styles.summaryNet}>{money(summaryExpense)}</Text>
      </View>
    </Panel>

    <View style={styles.actions}>
      <Pressable onPress={() => router.push({ pathname: '/transaction/new', params: { type: 'income' } })} style={({ pressed }) => [styles.actionIncome, pressed && styles.pressed]}><MaterialCommunityIcons name="plus" size={19} color="#111111" /><Text style={styles.actionIncomeText}>Ingreso</Text></Pressable>
      <Pressable onPress={() => router.push({ pathname: '/transaction/new', params: { type: 'expense' } })} style={({ pressed }) => [styles.actionExpense, pressed && styles.pressed]}><MaterialCommunityIcons name="minus" size={19} color={C.coral} /><Text style={styles.actionExpenseText}>Gasto</Text></Pressable>
    </View>

    <Title right={<Pressable onPress={() => router.push('/history')}><Text style={ui.lime}>Ver todos</Text></Pressable>}>Movimientos recientes</Title>
    {transactions.length === 0
      ? <Panel style={styles.empty}><View style={styles.emptyIcon}><MaterialCommunityIcons name="receipt-text-outline" size={20} color={C.lime} /></View><Text style={styles.transTitle}>Empieza con tu primer movimiento</Text><Text style={[ui.muted, { textAlign: 'center', lineHeight: 19 }]}>Registra un ingreso o gasto y aquí tendrás todo tu historial a la vista.</Text></Panel>
      : transactions.slice(0, 4).map(t => <Pressable key={t.id} onPress={() => router.push({ pathname: '/transaction/new', params: { id: String(t.id) } })} style={styles.transaction}><View style={styles.categoryIcon}><MaterialCommunityIcons name={t.type === 'income' ? 'arrow-bottom-left' : 'cart-outline'} size={18} color={t.type === 'income' ? C.green : C.coral} /></View><View style={{ flex: 1 }}><Text style={styles.transTitle}>{t.description || t.category}</Text><Text style={ui.muted}>{t.category} · {t.date}</Text></View><Text style={[styles.amount, { color: t.type === 'income' ? C.green : C.coral }]}>{t.type === 'income' ? '+' : '−'}{money(t.amount)}</Text></Pressable>)}

    <Title right={<Pressable onPress={() => router.push('/budgets')}><Text style={ui.lime}>Ver todos</Text></Pressable>}>Presupuestos</Title>
    {budgets.length === 0
      ? <Panel><Text style={ui.muted}>Crea un presupuesto mensual para mantener tus gastos en equilibrio.</Text></Panel>
      : budgets.filter(b => b.month === month).slice(0, 2).map(b => {
        const spent = monthRows.filter(t => t.type === 'expense' && t.category === b.category).reduce((a, t) => a + t.amount, 0);
        return <Panel key={b.id} style={styles.budget}><View style={styles.row}><Text style={styles.transTitle}>{b.category}</Text><Text style={ui.muted}>{money(spent)} / {money(b.limit_amount)}</Text></View><View style={styles.track}><View style={[styles.fill, { width: `${Math.min(100, spent / b.limit_amount * 100)}%` }]} /></View></Panel>;
      })}
  </Page>;
}

const styles = StyleSheet.create({
  balance: { backgroundColor: C.lime, borderRadius: 15, padding: 8 }, balanceInner: { backgroundColor: C.bg, borderRadius: 12, padding: 12 }, balanceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, balanceLabel: { color: '#111111', fontSize: 12, fontWeight: '700', marginBottom: 5, marginLeft: 1 }, balanceValue: { fontSize: 30, color: C.text, fontWeight: '700', marginTop: 22, marginBottom: 17, letterSpacing: -0.6 }, smallLabel: { color: '#888888', fontSize: 11 },
  summaryPanel: { padding: 0, overflow: 'hidden', borderWidth: 1, borderColor: '#292929' }, summaryHeader: { height: 66, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, summaryTitle: { color: C.text, fontSize: 13, fontWeight: '600' }, summaryArrow: { width: 29, height: 29, borderRadius: 15, backgroundColor: C.text, alignItems: 'center', justifyContent: 'center' }, periods: { height: 37, backgroundColor: '#111111', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' }, periodButton: { height: '100%', minWidth: 64, alignItems: 'center', justifyContent: 'center' }, periodLabel: { color: '#777777', fontSize: 12, fontWeight: '600' }, periodLabelActive: { color: C.lime }, periodIndicator: { position: 'absolute', bottom: 4, width: 14, height: 2, borderRadius: 2, backgroundColor: C.lime }, summaryContent: { minHeight: 105, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 17 }, summaryRing: { width: 55, height: 55, borderRadius: 28, borderWidth: 5, borderColor: C.cyan, borderLeftColor: C.purple, borderBottomColor: C.purple }, summaryNet: { color: C.text, fontSize: 14, fontWeight: '600' },
  totals: { flexDirection: 'row', justifyContent: 'space-between', gap: 14 }, totalItem: { flex: 1, minWidth: 0, gap: 4 }, total: { fontSize: 12, fontWeight: '700', flexShrink: 0 },
  actions: { flexDirection: 'row', gap: 10 }, actionIncome: { flex: 1, height: 49, borderRadius: 13, backgroundColor: C.lime, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 }, actionIncomeText: { color: '#111111', fontSize: 14, fontWeight: '700' }, actionExpense: { flex: 1, height: 49, borderRadius: 13, backgroundColor: C.surface, borderWidth: 1, borderColor: C.coral, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 }, actionExpenseText: { color: C.text, fontSize: 14, fontWeight: '700' }, pressed: { opacity: 0.82, transform: [{ scale: 0.98 }] },
  transaction: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.border }, categoryIcon: { width: 42, height: 42, borderRadius: 15, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' }, transTitle: { color: C.text, fontSize: 15, fontWeight: '600', marginBottom: 4 }, amount: { fontSize: 14, fontWeight: '700' },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 24 }, emptyIcon: { width: 42, height: 42, borderRadius: 15, backgroundColor: C.raised, alignItems: 'center', justifyContent: 'center' },
  budget: { padding: 16 }, row: { flexDirection: 'row', justifyContent: 'space-between' }, track: { height: 5, backgroundColor: C.raised, borderRadius: 5, marginTop: 12, overflow: 'hidden' }, fill: { height: 5, backgroundColor: C.lime, borderRadius: 5 },
});
