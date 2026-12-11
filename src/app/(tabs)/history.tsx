import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { C } from '@/constants/theme';
import { restoreTransaction, softDeleteTransaction, Transaction } from '@/database';
import { getTransactionsCache, refreshTransactionsCache } from '@/services/data-cache';
import { Page, Title, ui } from '@/components/finance-ui';
import { useCurrency } from '@/services/currency-context';
import { PagerTabActiveContext } from '@/components/pager-context';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const UNDO_DURATION = 7000;

function getCalendarMonthPrefix(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export default function HistoryScreen() {
  const active = useContext(PagerTabActiveContext);
  const { formatBase, formatOriginal, currency } = useCurrency();
  const [rows, setRows] = useState<Transaction[]>(getTransactionsCache);
  const [calendarMonth, setCalendarMonth] = useState(() => getCalendarMonthPrefix(new Date()));
  const [filter, setFilter] = useState('Todos');
  const [month, setMonth] = useState(true);
  const [recentlyDeleted, setRecentlyDeleted] = useState<Transaction | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const refresh = useCallback(() => {
    refreshTransactionsCache().then(nextRows => {
      setCalendarMonth(getCalendarMonthPrefix(new Date()));
      setRows(nextRows);
    }).catch(() => {});
  }, []);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  useEffect(() => { if (active) refresh(); }, [active, refresh]);
  useEffect(() => {
    if (!recentlyDeleted) return;
    const deletedId = recentlyDeleted.id;
    undoTimer.current = setTimeout(() => {
      setRecentlyDeleted(current => current?.id === deletedId ? null : current);
      undoTimer.current = null;
    }, UNDO_DURATION);
    return () => {
      if (undoTimer.current) clearTimeout(undoTimer.current);
      undoTimer.current = null;
    };
  }, [recentlyDeleted]);
  useEffect(() => () => {
    if (undoTimer.current) clearTimeout(undoTimer.current);
  }, []);
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const scheduleNextMonthRefresh = () => {
      const now = new Date();
      setCalendarMonth(getCalendarMonthPrefix(now));
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      timeout = setTimeout(scheduleNextMonthRefresh, Math.max(1, nextMonth.getTime() - now.getTime()));
    };
    const now = new Date();
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    timeout = setTimeout(scheduleNextMonthRefresh, Math.max(1, nextMonth.getTime() - now.getTime()));
    return () => clearTimeout(timeout);
  }, []);
  const monthPrefix = month ? calendarMonth : null;
  const visible = useMemo(() => rows.filter(item => (filter === 'Todos' || (filter === 'Ingresos' ? item.type === 'income' : item.type === 'expense'))
    && (!monthPrefix || item.date.startsWith(monthPrefix))), [filter, monthPrefix, rows]);
  const remove = useCallback((transaction: Transaction) => Alert.alert('Mover a papelera', 'Podrás restaurar este movimiento desde Papelera.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: async () => { await softDeleteTransaction(transaction.id); setRecentlyDeleted(transaction); refresh(); } },
  ]), [refresh]);
  const undo = useCallback(async () => {
    if (!recentlyDeleted) return;
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = null;
    await restoreTransaction(recentlyDeleted.id);
    setRecentlyDeleted(null);
    refresh();
  }, [recentlyDeleted, refresh]);

  const renderTransaction = useCallback(({ item: transaction }: { item: Transaction }) => (
    <View style={styles.item}>
      <View style={styles.icon}><MaterialCommunityIcons name={transaction.type === 'income' ? 'cash-plus' : 'cart-outline'} size={18} color={transaction.type === 'income' ? C.green : C.coral}/></View>
      <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: '/transaction/new', params: { id: String(transaction.id) } })}><Text style={styles.name}>{transaction.description || transaction.category}</Text><Text style={ui.muted}>{transaction.category} · {transaction.date}</Text></Pressable>
      <View style={{ alignItems: 'flex-end', gap: 7 }}><Text style={{ color: transaction.type === 'income' ? C.green : C.coral, fontSize: 14, fontWeight: '800' }}>{transaction.type === 'income' ? '+' : '−'} {formatBase(transaction.amount)}</Text>{transaction.currency !== currency && <Text style={ui.muted}>{formatOriginal(transaction.original_amount, transaction.currency)}</Text>}<View style={styles.controls}><Pressable style={styles.editAction} onPress={() => router.push({ pathname: '/transaction/new', params: { id: String(transaction.id) } })}><Text style={ui.lime}>Editar</Text></Pressable><Pressable style={styles.deleteAction} onPress={() => remove(transaction)}><Text style={{ color: C.coral }}>Eliminar</Text></Pressable></View></View>
    </View>
  ), [currency, formatBase, formatOriginal, remove]);

  const listHeader = useMemo(() => (
    <View style={[styles.listHeader, visible.length > 0 && styles.listHeaderWithRows]}>
      <Title right={<View style={styles.titleActions}><Pressable onPress={() => router.push('/trash' as never)} style={styles.trashButton}><MaterialCommunityIcons name="trash-can-outline" size={17} color={C.text}/><Text style={ui.text}>Papelera</Text></Pressable><Pressable style={styles.add} onPress={() => router.push({ pathname: '/transaction/new', params: { type: 'expense' } })}><MaterialCommunityIcons name="plus" size={21} color="#111"/></Pressable></View>}>Movimientos</Title>
      <View style={styles.filters}>{['Todos', 'Ingresos', 'Gastos'].map(value => <Pressable key={value} onPress={() => setFilter(value)} style={[styles.pill, filter === value && styles.selected]}><Text style={[styles.pillText, filter === value && styles.selectedText]}>{value}</Text></Pressable>)}<Pressable style={styles.pill} onPress={() => setMonth(value => !value)}><Text style={styles.pillText}>{month ? new Date(Number(calendarMonth.slice(0, 4)), Number(calendarMonth.slice(5, 7)) - 1, 1).toLocaleDateString('es-MX', { month: 'long' }) : 'Todo el tiempo'}</Text></Pressable></View>
      <Text style={ui.muted}>{month ? 'Este mes' : 'Todo el tiempo'} · {visible.length} movimientos</Text>
      {recentlyDeleted && <View style={styles.undoBanner}><Text style={styles.undoText}>Movimiento enviado a Papelera</Text><View style={styles.undoActions}><UndoProgress key={recentlyDeleted.id} /><Pressable onPress={undo}><Text style={styles.undoAction}>Deshacer</Text></Pressable></View></View>}
      {visible.length === 0 && <View style={styles.empty}><MaterialCommunityIcons name="receipt-text-outline" size={30} color={C.muted}/><Text style={ui.text}>No hay movimientos para mostrar</Text><Text style={ui.muted}>Registra un ingreso o gasto para comenzar.</Text></View>}
    </View>
  ), [calendarMonth, filter, month, recentlyDeleted, undo, visible.length]);

  return <Page scroll={false}>
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.listContent}
      data={visible}
      keyExtractor={transaction => String(transaction.id)}
      renderItem={renderTransaction}
      ListHeaderComponent={listHeader}
      ItemSeparatorComponent={ItemSeparator}
      showsVerticalScrollIndicator={false}
      initialNumToRender={10}
      maxToRenderPerBatch={10}
      windowSize={7}
    />
  </Page>;
}

function ItemSeparator() {
  return <View style={styles.separator} />;
}

function UndoProgress() {
  const progress = useSharedValue(0);
  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: 50.27 * (1 - progress.value),
  }));
  useEffect(() => {
    progress.value = withTiming(1, { duration: UNDO_DURATION });
  }, [progress]);
  return <Svg width={20} height={20} viewBox="0 0 20 20" accessibilityLabel="Tiempo restante para deshacer">
    <Circle cx={10} cy={10} r={8} fill="none" stroke={C.border} strokeWidth={2} />
    <AnimatedCircle animatedProps={animatedProps} cx={10} cy={10} r={8} fill="none" stroke={C.lime} strokeWidth={2} strokeDasharray="50.27 50.27" strokeLinecap="round" rotation={-90} origin="10, 10" />
  </Svg>;
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  listContent: { paddingBottom: 108 },
  listHeader: { gap: 14 },
  listHeaderWithRows: { paddingBottom: 14 },
  separator: { height: 14 },
  titleActions: { flexDirection: 'row', alignItems: 'center', gap: 8 }, trashButton: { height: 34, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, borderRadius: 15, backgroundColor: C.surface },
  add: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }, filters: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' }, pill: { paddingHorizontal: 12, height: 32, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface }, selected: { backgroundColor: C.lime }, pillText: { fontSize: 12, color: C.text, fontWeight: '600' }, selectedText: { color: '#111' },
  undoBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.raised, borderRadius: 13, paddingHorizontal: 14, paddingVertical: 12 }, undoText: { color: C.text, fontSize: 13 }, undoActions: { flexDirection: 'row', alignItems: 'center', gap: 12 }, undoAction: { color: C.lime, fontWeight: '800' }, empty: { alignItems: 'center', justifyContent: 'center', gap: 12, padding: 42, backgroundColor: C.surface, borderRadius: 17, marginTop: 8 },
  item: { minHeight: 79, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 15, backgroundColor: C.surface, paddingHorizontal: 11, paddingVertical: 10 }, icon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: C.raised }, name: { color: C.text, fontSize: 14, fontWeight: '600', marginBottom: 4 }, controls: { flexDirection: 'row', gap: 5 }, editAction: { borderWidth: 1, borderColor: C.lime, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 }, deleteAction: { borderWidth: 1, borderColor: C.coral, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
});
