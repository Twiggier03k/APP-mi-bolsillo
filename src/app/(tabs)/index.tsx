import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useContext, useMemo, useSyncExternalStore, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '@/constants/theme';
import { Transaction, Budget, getSetting } from '@/database';
import { getBudgetsCache, getTransactionsCache, refreshBudgetsCache, refreshTransactionsCache } from '@/services/data-cache';
import { Page, Panel, Title, ui } from '@/components/finance-ui';
import { InPagerContext, PagerTabActiveContext, TabPath } from '@/components/pager-context';
import { checkBudgetAlerts } from '@/services/budget-alerts';
import { useCurrency } from '@/services/currency-context';
import ArbolMistico from '@/components/arbol-mistico';

const localDateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const subscribeDate = () => () => {};
const getToday = () => localDateKey(new Date());
const getMonth = () => getToday().slice(0, 7);
const getWeekStart = () => {
  const date = new Date();
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return localDateKey(date);
};
const SERVER_DATE = '1970-01-01';
const getServerToday = () => SERVER_DATE;
const getServerMonth = () => SERVER_DATE.slice(0, 7);

export default function HomeScreen() {
  const { formatBase, formatOriginal, currency } = useCurrency();
  const navigateToTab = useContext(InPagerContext);
  const isActive = useContext(PagerTabActiveContext);
  const [transactions, setTransactions] = useState<Transaction[]>(getTransactionsCache);
  const [budgets, setBudgets] = useState<Budget[]>(getBudgetsCache);
  const [openingBalance, setOpeningBalance] = useState(0);
  const [summaryPeriod, setSummaryPeriod] = useState<'Día' | 'Semana' | 'Mes'>('Mes');
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [petVisible, setPetVisible] = useState(false);
  const refresh = useCallback(async () => {
    try {
      const [nextTransactions, nextBudgets, savedOpeningBalance] = await Promise.all([refreshTransactionsCache(), refreshBudgetsCache(), getSetting('opening_balance', '0')]);
      setTransactions(nextTransactions);
      setBudgets(nextBudgets);
      setOpeningBalance(Number(savedOpeningBalance) || 0);
      await checkBudgetAlerts(nextBudgets, nextTransactions, formatBase);
    } catch { /* Keep the cached view available if a refresh fails. */ }
  }, [formatBase]);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const today = useSyncExternalStore(subscribeDate, getToday, getServerToday);
  const month = useSyncExternalStore(subscribeDate, getMonth, getServerMonth);
  const weekStartKey = useSyncExternalStore(subscribeDate, getWeekStart, getServerToday);
  const { monthRows, income, expense, balance, summaryExpense } = useMemo(() => {
    const monthRows: Transaction[] = [];
    let income = 0;
    let expense = 0;
    let balance = openingBalance;
    let summaryExpense = 0;
    for (const transaction of transactions) {
      const inMonth = transaction.date.startsWith(month);
      if (inMonth) {
        monthRows.push(transaction);
        if (transaction.type === 'income') income += transaction.amount;
        else expense += transaction.amount;
      }
      balance += transaction.type === 'income' ? transaction.amount : -transaction.amount;
      const inSummary = summaryPeriod === 'Día'
        ? transaction.date === today
        : summaryPeriod === 'Semana'
          ? transaction.date >= weekStartKey && transaction.date <= today
          : inMonth;
      if (inSummary && transaction.type === 'expense') summaryExpense += transaction.amount;
    }
    return { monthRows, income, expense, balance, summaryExpense };
  }, [month, openingBalance, summaryPeriod, today, transactions, weekStartKey]);
  // Single pass over the month rows instead of one filter+reduce per budget.
  const spentByCategory = useMemo(() => {
    const totals = new Map<string, number>();
    for (const transaction of monthRows) {
      if (transaction.type !== 'expense') continue;
      totals.set(transaction.category, (totals.get(transaction.category) ?? 0) + transaction.amount);
    }
    return totals;
  }, [monthRows]);
  const openTab = (path: TabPath) => {
    if (navigateToTab) navigateToTab(path);
    else router.push(path as never);
  };
  return <Page>
    <View style={styles.homeSwitchRow}>
      <Text style={styles.homeSwitchText}>Mostrar mascota</Text>
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel="Mostrar mascota"
        accessibilityState={{ checked: petVisible }}
        onPress={() => setPetVisible(value => !value)}
        style={[styles.homeSwitch, petVisible && styles.homeSwitchActive]}
      >
        <View style={[styles.homeSwitchThumb, petVisible && styles.homeSwitchThumbActive]} />
      </Pressable>
    </View>
    {!petVisible
      ? <View style={styles.balance}>
        <Text style={styles.balanceLabel}>Balance total:</Text>
        <View style={styles.balanceInner}>
          <View style={styles.balanceTop}>
            <Text style={styles.smallLabel}>Saldo actual:</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={balanceVisible ? 'Ocultar importes' : 'Mostrar importes'} hitSlop={8} style={styles.visibilityButton} onPress={() => setBalanceVisible(value => !value)}>
              <MaterialCommunityIcons name={balanceVisible ? 'eye-outline' : 'eye-off-outline'} size={24} color={C.text} />
            </Pressable>
          </View>
          <Text style={styles.balanceValue}>{balanceVisible ? formatBase(balance) : '••••••'}</Text>
          <View style={styles.totals}>
            <View style={styles.totalItem}><Text style={styles.smallLabel}>Ingresos</Text><Text style={[styles.total, { color: C.green }]}>{balanceVisible ? `+ ${formatBase(income)}` : '••••••'}</Text></View>
            <View style={styles.totalItem}><Text style={styles.smallLabel}>Gastos</Text><Text style={[styles.total, { color: C.coral }]}>{balanceVisible ? `− ${formatBase(expense)}` : '••••••'}</Text></View>
          </View>
        </View>
      </View>
      : <ArbolMistico balance={balance} onRefresh={refresh} active={isActive} />}

    <Panel style={styles.summaryPanel}>
      <Pressable style={styles.summaryHeader} onPress={() => openTab('/statistics')}>
        <Text style={styles.summaryTitle}>Resumen:</Text>
        <View style={styles.summaryArrow}><MaterialCommunityIcons name="arrow-right" size={16} color={C.bg} /></View>
      </Pressable>
      <View style={styles.periods}>{(['Día', 'Semana', 'Mes'] as const).map(period => <Pressable key={period} onPress={() => setSummaryPeriod(period)} style={styles.periodButton}><Text style={[styles.periodLabel, summaryPeriod === period && styles.periodLabelActive]}>{period}</Text>{summaryPeriod === period && <View style={styles.periodIndicator} />}</Pressable>)}</View>
      <View style={styles.summaryContent}>
        <View style={styles.summaryRing} />
        <Text style={styles.summaryNet}>{formatBase(summaryExpense)}</Text>
      </View>
    </Panel>

    <View style={styles.actions}>
      <Pressable onPress={() => router.push({ pathname: '/transaction/new', params: { type: 'income' } })} style={({ pressed }) => [styles.actionIncome, pressed && styles.pressed]}><MaterialCommunityIcons name="plus" size={19} color="#111111" /><Text style={styles.actionIncomeText}>Ingreso</Text></Pressable>
      <Pressable onPress={() => router.push({ pathname: '/transaction/new', params: { type: 'expense' } })} style={({ pressed }) => [styles.actionExpense, pressed && styles.pressed]}><MaterialCommunityIcons name="minus" size={19} color={C.coral} /><Text style={styles.actionExpenseText}>Gasto</Text></Pressable>
    </View>

    <Title right={<Pressable onPress={() => openTab('/history')}><Text style={ui.lime}>Ver todos</Text></Pressable>}>Movimientos recientes</Title>
    {transactions.length === 0
      ? <Panel style={styles.empty}><View style={styles.emptyIcon}><MaterialCommunityIcons name="receipt-text-outline" size={20} color={C.lime} /></View><Text style={styles.transTitle}>Empieza con tu primer movimiento</Text><Text style={[ui.muted, { textAlign: 'center', lineHeight: 19 }]}>Registra un ingreso o gasto y aquí tendrás todo tu historial a la vista.</Text></Panel>
      : transactions.slice(0, 4).map(t => <Pressable key={t.id} onPress={() => router.push({ pathname: '/transaction/new', params: { id: String(t.id) } })} style={styles.transaction}><View style={styles.categoryIcon}><MaterialCommunityIcons name={t.type === 'income' ? 'arrow-bottom-left' : 'cart-outline'} size={18} color={t.type === 'income' ? C.green : C.coral} /></View><View style={{ flex: 1 }}><Text style={styles.transTitle}>{t.description || t.category}</Text><Text style={ui.muted}>{t.category} · {t.date}</Text>{t.currency !== currency && <Text style={ui.muted}>{formatOriginal(t.original_amount, t.currency)}</Text>}</View><Text style={[styles.amount, { color: t.type === 'income' ? C.green : C.coral }]}>{t.type === 'income' ? '+' : '−'}{formatBase(t.amount)}</Text></Pressable>)}

    <Title right={<Pressable onPress={() => openTab('/budgets')}><Text style={ui.lime}>Ver todos</Text></Pressable>}>Presupuestos</Title>
    {budgets.length === 0
      ? <Panel><Text style={ui.muted}>Crea un presupuesto mensual para mantener tus gastos en equilibrio.</Text></Panel>
      : budgets.filter(b => b.month === month).slice(0, 2).map(b => {
        const spent = spentByCategory.get(b.category) ?? 0;
        return <Panel key={b.id} style={styles.budget}><View style={styles.row}><Text style={styles.transTitle}>{b.category}</Text><Text style={ui.muted}>{formatBase(spent)} / {formatBase(b.limit_amount)}</Text></View><View style={styles.track}><View style={[styles.fill, { width: `${Math.min(100, spent / b.limit_amount * 100)}%` }]} /></View></Panel>;
      })}
  </Page>;
}

const styles = StyleSheet.create({
  homeSwitchRow: { minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }, homeSwitch: { width: 48, height: 28, borderRadius: 14, padding: 3, justifyContent: 'center', backgroundColor: C.raised, borderWidth: 1, borderColor: C.border }, homeSwitchActive: { backgroundColor: C.lime, borderColor: C.lime }, homeSwitchThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: C.text, alignSelf: 'flex-start' }, homeSwitchThumbActive: { alignSelf: 'flex-end', backgroundColor: '#111111' }, homeSwitchText: { color: C.muted, fontSize: 13, fontWeight: '700' },
  balance: { backgroundColor: C.lime, borderRadius: 15, padding: 8 }, balanceInner: { backgroundColor: C.bg, borderRadius: 12, padding: 12 }, balanceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, visibilityButton: { minWidth: 44, minHeight: 44, marginVertical: -14, marginRight: -10, alignItems: 'center', justifyContent: 'center' }, balanceLabel: { color: '#111111', fontSize: 12, fontWeight: '700', marginBottom: 5, marginLeft: 1 }, balanceValue: { fontSize: 30, color: C.text, fontWeight: '700', marginTop: 22, marginBottom: 17, letterSpacing: -0.6 }, smallLabel: { color: '#888888', fontSize: 11 },
  summaryPanel: { padding: 0, overflow: 'hidden', borderWidth: 1, borderColor: '#292929' }, summaryHeader: { height: 66, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, summaryTitle: { color: C.text, fontSize: 13, fontWeight: '600' }, summaryArrow: { width: 29, height: 29, borderRadius: 15, backgroundColor: C.text, alignItems: 'center', justifyContent: 'center' }, periods: { height: 37, backgroundColor: '#111111', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' }, periodButton: { height: '100%', minWidth: 64, alignItems: 'center', justifyContent: 'center' }, periodLabel: { color: '#777777', fontSize: 12, fontWeight: '600' }, periodLabelActive: { color: C.lime }, periodIndicator: { position: 'absolute', bottom: 4, width: 14, height: 2, borderRadius: 2, backgroundColor: C.lime }, summaryContent: { minHeight: 105, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 17 }, summaryRing: { width: 55, height: 55, borderRadius: 28, borderWidth: 5, borderColor: C.cyan, borderLeftColor: C.purple, borderBottomColor: C.purple }, summaryNet: { color: C.text, fontSize: 14, fontWeight: '600' },
  totals: { flexDirection: 'row', justifyContent: 'space-between', gap: 14 }, totalItem: { flex: 1, minWidth: 0, gap: 4 }, total: { fontSize: 12, fontWeight: '700', flexShrink: 0 },
  actions: { flexDirection: 'row', gap: 10 }, actionIncome: { flex: 1, height: 49, borderRadius: 13, backgroundColor: C.lime, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 }, actionIncomeText: { color: '#111111', fontSize: 14, fontWeight: '700' }, actionExpense: { flex: 1, height: 49, borderRadius: 13, backgroundColor: C.surface, borderWidth: 1, borderColor: C.coral, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 }, actionExpenseText: { color: C.text, fontSize: 14, fontWeight: '700' }, pressed: { opacity: 0.82, transform: [{ scale: 0.98 }] },
  transaction: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.border }, categoryIcon: { width: 42, height: 42, borderRadius: 15, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' }, transTitle: { color: C.text, fontSize: 15, fontWeight: '600', marginBottom: 4 }, amount: { fontSize: 14, fontWeight: '700' },
  empty: { alignItems: 'center', gap: 10, paddingVertical: 24 }, emptyIcon: { width: 42, height: 42, borderRadius: 15, backgroundColor: C.raised, alignItems: 'center', justifyContent: 'center' },
  budget: { padding: 16 }, row: { flexDirection: 'row', justifyContent: 'space-between' }, track: { height: 5, backgroundColor: C.raised, borderRadius: 5, marginTop: 12, overflow: 'hidden' }, fill: { height: 5, backgroundColor: C.lime, borderRadius: 5 },
});
