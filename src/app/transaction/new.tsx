import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams, usePathname } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C } from '@/constants/theme';
import { Category, Kind, listBudgets, listCategories, listTransactions, saveRecurringTransaction, saveTransaction } from '@/database';
import { AppHeader, BottomBar, ui } from '@/components/finance-ui';
import DatePicker, { toISO } from '@/components/date-picker';
import { checkBudgetAlerts } from '@/services/budget-alerts';
import { CURRENCIES, CurrencyCode, useCurrency } from '@/services/currency-context';

export default function TransactionForm() {
  const params = useLocalSearchParams<{ type?: string; id?: string; recurring?: string }>();
  const pathname = usePathname();
  const { currency: preferredCurrency, rates, toBaseMinor, minorUnits, formatBase } = useCurrency();
  const [type, setType] = useState<Kind>(params.type === 'income' ? 'income' : 'expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(params.type === 'income' ? 'Salario' : 'Comida');
  const [categories, setCategories] = useState<Category[]>([]);
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(toISO(new Date()));
  const [entryCurrency, setEntryCurrency] = useState<CurrencyCode | null>(null);
  const [recurring, setRecurring] = useState(params.recurring === '1');
  const selectedCurrency = entryCurrency ?? preferredCurrency;
  const categoryOptions = categories.map(item => item.name);
  const visibleCategories = categoryOptions.includes(category) ? categoryOptions : [...categoryOptions, category];

  useFocusEffect(useCallback(() => {
    listCategories(type).then(setCategories).catch(() => {});
  }, [type]));
  useEffect(() => {
    if (!params.id) return;
    listTransactions().then(rows => {
      const transaction = rows.find(item => item.id === Number(params.id));
      if (!transaction) return;
      setType(transaction.type);
      setAmount(String(transaction.original_amount / minorUnits(transaction.currency as CurrencyCode)));
      setEntryCurrency(transaction.currency as CurrencyCode);
      setCategory(transaction.category);
      setDescription(transaction.description);
      setDate(transaction.date);
    });
  }, [minorUnits, params.id]);

  const chooseType = (value: Kind) => { setType(value); setCategory(value === 'income' ? 'Salario' : 'Comida'); };
  const submit = async () => {
    const majorAmount = Number(amount.replace(',', '.'));
    if (!Number.isFinite(majorAmount) || majorAmount <= 0) { Alert.alert('Cantidad inválida', 'Ingresa una cantidad mayor a cero.'); return; }
    const parsedDate = new Date(`${date}T00:00:00`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.getTime()) || toISO(parsedDate) !== date) { Alert.alert('Fecha inválida', 'Selecciona una fecha válida.'); return; }
    try {
      const originalAmount = Math.round(majorAmount * minorUnits(selectedCurrency));
      const baseAmount = toBaseMinor(majorAmount, selectedCurrency);
      const value = { type, amount: baseAmount, original_amount: originalAmount, currency: selectedCurrency, category, description: description.trim().slice(0, 100), date };
      if (recurring && !params.id) await saveRecurringTransaction({ ...value, start_date: date });
      else await saveTransaction(value, params.id ? Number(params.id) : undefined);
      try {
        const [transactions, budgets] = await Promise.all([listTransactions(), listBudgets()]);
        await checkBudgetAlerts(budgets, transactions, formatBase);
      } catch { /* Saving succeeded even if a budget alert could not be delivered. */ }
      router.back();
    } catch (error) {
      Alert.alert('No se pudo guardar', error instanceof Error ? error.message : 'Revisa los datos e inténtalo de nuevo.');
    }
  };

  return <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
    <AppHeader />
    <ScrollView style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.top}><Pressable onPress={() => router.back()}><MaterialCommunityIcons name="close" size={22} color={C.text}/></Pressable><Text style={styles.title}>{params.id ? 'Editar movimiento' : 'Nuevo movimiento'}</Text><View style={{ width: 22 }}/></View>
      <View style={styles.segment}>{(['expense', 'income'] as Kind[]).map(value => <Pressable key={value} onPress={() => chooseType(value)} style={[styles.segmentItem, type === value && styles.selected]}><Text style={{ color: type === value ? '#111' : C.text, fontWeight: '700' }}>{value === 'expense' ? 'Gasto' : 'Ingreso'}</Text></Pressable>)}</View>
      <Text style={styles.label}>Moneda del movimiento</Text>
      <View style={styles.chips}>{CURRENCIES.filter(item => item.code === 'MXN' || rates[item.code]).map(item => <Pressable key={item.code} onPress={() => setEntryCurrency(item.code)} style={[styles.chip, selectedCurrency === item.code && styles.selected]}><Text style={{ color: selectedCurrency === item.code ? '#111' : C.text, fontSize: 12, fontWeight: '700' }}>{item.code}</Text></Pressable>)}</View>
      <View style={styles.amount}><Text style={ui.muted}>Monto · {selectedCurrency}</Text><View style={styles.amountRow}><TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor="#777" style={styles.amountInput}/><Text style={styles.currencySymbol}>{selectedCurrency}</Text></View></View>
      <Text style={styles.label}>Categoría</Text>
      <View style={styles.chips}>{visibleCategories.map(value => <Pressable key={value} onPress={() => setCategory(value)} style={[styles.chip, category === value && styles.selected]}><Text style={{ color: category === value ? '#111' : C.text, fontSize: 12, fontWeight: '700' }}>{value}</Text></Pressable>)}<Pressable onPress={() => router.push('/categories' as never)} style={styles.manageChip}><MaterialCommunityIcons name="plus" size={16} color={C.lime}/><Text style={styles.manageText}>Agregar</Text></Pressable></View>
      <DatePicker value={date} onChange={setDate}/>
      <Text style={styles.label}>Nota</Text><TextInput value={description} onChangeText={setDescription} maxLength={100} placeholder="Ej. Renta, salario o veterinario" placeholderTextColor="#777" style={styles.input}/>
      {!params.id && <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: recurring }} onPress={() => setRecurring(value => !value)} style={styles.recurring}><MaterialCommunityIcons name={recurring ? 'checkbox-marked' : 'checkbox-blank-outline'} size={21} color={recurring ? C.lime : C.muted}/><View style={{ flex: 1 }}><Text style={{ color: C.text, fontWeight: '700' }}>Repetir cada mes</Text><Text style={ui.muted}>Se registrará automáticamente una vez al mes</Text></View></Pressable>}
      <Pressable onPress={submit} style={ui.button}><Text style={ui.buttonText}>Guardar movimiento</Text></Pressable>
    </ScrollView>
    <BottomBar pathname={pathname}/>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg }, page: { flex: 1, backgroundColor: C.bg }, content: { padding: 18, paddingTop: 24, paddingBottom: 116, gap: 13, maxWidth: 600, width: '100%', alignSelf: 'center' }, top: { height: 39, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }, title: { color: C.text, fontSize: 20, fontWeight: '700', letterSpacing: -0.4 },
  segment: { height: 44, backgroundColor: C.surface, borderRadius: 15, flexDirection: 'row', padding: 3 }, segmentItem: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 12 }, selected: { backgroundColor: C.lime }, amount: { height: 104, borderRadius: 17, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderColor: C.border }, amountRow: { flexDirection: 'row', alignItems: 'center', gap: 8 }, amountInput: { fontSize: 29, color: C.text, fontWeight: '700', minWidth: 140, textAlign: 'center', padding: 0 }, currencySymbol: { color: C.muted, fontSize: 13, fontWeight: '700' },
  label: { fontSize: 12, color: C.text, fontWeight: '700', marginTop: 1, letterSpacing: 0.1 }, chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, chip: { backgroundColor: C.surface, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9 }, manageChip: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: C.surface, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 9 }, manageText: { color: C.lime, fontSize: 12, fontWeight: '700' }, input: { backgroundColor: C.surface, color: C.text, minHeight: 47, borderRadius: 13, paddingHorizontal: 14, fontSize: 14, borderWidth: 1, borderColor: C.border }, recurring: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, backgroundColor: C.surface, borderRadius: 14 },
});
