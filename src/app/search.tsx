import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput, TextStyle, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C } from '@/constants/theme';
import { listTransactions, Transaction } from '@/database';
import { useCurrency } from '@/services/currency-context';

function Highlight({ value, query, style }: { value: string; query: string; style?: StyleProp<TextStyle> }) {
  const start = value.toLocaleLowerCase('es-MX').indexOf(query.toLocaleLowerCase('es-MX'));
  if (!query || start < 0) return <Text style={style}>{value}</Text>;
  const end = start + query.length;
  return <Text style={style}>{value.slice(0, start)}<Text style={styles.match}>{value.slice(start, end)}</Text>{value.slice(end)}</Text>;
}

export default function SearchScreen() {
  const { formatBase, formatOriginal, currency } = useCurrency();
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<Transaction[]>([]);
  const refresh = useCallback(() => { listTransactions().then(setRows).catch(() => {}); }, []);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const term = query.trim();
  const results = useMemo(() => {
    if (!term) return [];
    const normalized = term.toLocaleLowerCase('es-MX');
    return rows.filter(item => [
      item.description,
      item.category,
      item.date,
      formatBase(item.amount),
      formatOriginal(item.original_amount, item.currency),
    ].some(value => value.toLocaleLowerCase('es-MX').includes(normalized)));
  }, [formatBase, formatOriginal, rows, term]);

  return <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
    <View style={styles.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Volver" onPress={() => router.back()} style={styles.back}><MaterialCommunityIcons name="arrow-left" size={20} color={C.text} /></Pressable>
      <Text style={styles.heading}>Buscar</Text>
      <View style={styles.back} />
    </View>
    <View style={styles.searchBox}>
      <MaterialCommunityIcons name="magnify" size={20} color={C.muted} />
      <TextInput
        autoFocus
        value={query}
        onChangeText={setQuery}
        placeholder="Descripción, categoría, fecha o monto"
        placeholderTextColor={C.muted}
        returnKeyType="search"
        accessibilityLabel="Buscar movimientos"
        style={styles.input}
      />
      {!!query && <Pressable accessibilityRole="button" accessibilityLabel="Borrar búsqueda" onPress={() => setQuery('')}><MaterialCommunityIcons name="close-circle" size={18} color={C.muted} /></Pressable>}
    </View>
    <Text style={styles.count}>{term ? `${results.length} resultados` : 'Busca entre tus movimientos'}</Text>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.results}>
      {!term
        ? <View style={styles.empty}><MaterialCommunityIcons name="text-search" size={28} color={C.lime} /><Text style={styles.emptyText}>Escribe algo para buscar</Text><Text style={styles.hint}>Puedes buscar por descripción, categoría, fecha o monto.</Text></View>
        : results.length === 0
          ? <View style={styles.empty}><MaterialCommunityIcons name="magnify-close" size={28} color={C.muted} /><Text style={styles.emptyText}>No encontré coincidencias</Text><Text style={styles.hint}>Prueba con otra palabra o monto.</Text></View>
          : results.map(item => <Pressable key={item.id} onPress={() => router.push({ pathname: '/transaction/new', params: { id: String(item.id) } })} style={styles.result}>
            <View style={[styles.resultIcon, { backgroundColor: item.type === 'income' ? 'rgba(149,224,115,0.12)' : 'rgba(255,112,112,0.12)' }]}><MaterialCommunityIcons name={item.type === 'income' ? 'cash-plus' : 'cart-outline'} size={18} color={item.type === 'income' ? C.green : C.coral} /></View>
            <View style={styles.details}>
              <Highlight value={item.description || item.category} query={term} style={styles.title} />
              <View style={styles.meta}><Highlight value={item.category} query={term} style={styles.muted} /><Text style={styles.muted}> · </Text><Highlight value={item.date} query={term} style={styles.muted} /></View>
            </View>
            <View style={styles.amount}>
              <Highlight value={`${item.type === 'income' ? '+' : '−'} ${formatBase(item.amount)}`} query={term} style={[styles.amountText, { color: item.type === 'income' ? C.green : C.coral }]} />
              {item.currency !== currency && <Text style={styles.muted}>{formatOriginal(item.original_amount, item.currency)}</Text>}
            </View>
          </Pressable>)}
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  back: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: C.surface },
  heading: { color: C.text, fontSize: 19, fontWeight: '700' },
  searchBox: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 9, marginHorizontal: 16, marginTop: 8, paddingHorizontal: 13, borderRadius: 14, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface },
  input: { flex: 1, color: C.text, fontSize: 14, paddingVertical: 10 },
  count: { color: C.muted, fontSize: 12, marginHorizontal: 18, marginTop: 15, marginBottom: 8 },
  results: { flexGrow: 1, paddingHorizontal: 16, paddingBottom: 28, gap: 8 },
  empty: { flex: 1, minHeight: 280, alignItems: 'center', justifyContent: 'center', gap: 9, paddingHorizontal: 24 },
  emptyText: { color: C.text, fontSize: 15, fontWeight: '700' },
  hint: { color: C.muted, fontSize: 12, textAlign: 'center', lineHeight: 18 },
  result: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 11, paddingVertical: 10, borderRadius: 15, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface },
  resultIcon: { width: 36, height: 36, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  details: { flex: 1, gap: 5, minWidth: 0 },
  title: { color: C.text, fontSize: 14, fontWeight: '700' },
  meta: { flexDirection: 'row', flexWrap: 'wrap' },
  muted: { color: C.muted, fontSize: 11 },
  amount: { alignItems: 'flex-end', gap: 4 },
  amountText: { fontSize: 12, fontWeight: '700' },
  match: { color: '#10150b', backgroundColor: C.lime, fontWeight: '900' },
});
