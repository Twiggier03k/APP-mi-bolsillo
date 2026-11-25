import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '@/constants/theme';
import { listRecurringTransactions, RecurringTransaction, stopRecurringTransaction } from '@/database';
import { Page, Panel, Title, ui } from '@/components/finance-ui';
import { useCurrency } from '@/services/currency-context';

export default function RecurringScreen() {
  const { formatBase, formatOriginal, currency } = useCurrency();
  const [rules, setRules] = useState<RecurringTransaction[]>([]);
  const refresh = useCallback(() => { listRecurringTransactions().then(setRules).catch(() => {}); }, []);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  const stop = (rule: RecurringTransaction) => Alert.alert('Detener movimiento recurrente', `¿Dejar de repetir “${rule.description || rule.category}” cada mes?`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Detener', style: 'destructive', onPress: () => stopRecurringTransaction(rule.id).then(refresh) },
  ]);

  return <Page>
    <Title right={<Pressable accessibilityRole="button" accessibilityLabel="Crear movimiento recurrente" style={styles.add} onPress={() => router.push({ pathname: '/transaction/new', params: { type: 'expense', recurring: '1' } })}><MaterialCommunityIcons name="plus" size={20} color="#111" /></Pressable>}>Recurrentes</Title>
    <Panel style={styles.intro}><Text style={ui.text}>Registra una vez tus movimientos mensuales</Text><Text style={ui.muted}>Mi Bolsillo creará un movimiento por mes al abrir la app. Puedes detener una regla cuando quieras; los movimientos ya registrados se conservan.</Text></Panel>
    {rules.length === 0 ? <Panel style={styles.empty}><MaterialCommunityIcons name="autorenew" size={28} color={C.lime} /><Text style={ui.text}>Aún no tienes movimientos recurrentes</Text><Text style={[ui.muted, { textAlign: 'center' }]}>Agrega renta, salario, suscripciones o servicios para evitar capturarlos cada mes.</Text><Pressable style={styles.button} onPress={() => router.push({ pathname: '/transaction/new', params: { type: 'expense', recurring: '1' } })}><Text style={styles.buttonText}>Agregar recurrente</Text></Pressable></Panel>
      : rules.map(rule => <Panel key={rule.id} style={styles.card}>
        <View style={styles.icon}><MaterialCommunityIcons name={rule.type === 'income' ? 'cash-plus' : 'autorenew'} size={19} color={rule.type === 'income' ? C.green : C.lime} /></View>
        <View style={styles.details}><Text style={styles.name}>{rule.description || rule.category}</Text><Text style={ui.muted}>{rule.type === 'income' ? 'Ingreso' : 'Gasto'} · {rule.category} · Desde {rule.start_date}</Text></View>
        <View style={styles.trailing}><Text style={[styles.amount, { color: rule.type === 'income' ? C.green : C.coral }]}>{formatBase(rule.amount)}</Text>{rule.currency !== currency && <Text style={ui.muted}>{formatOriginal(rule.original_amount, rule.currency)}</Text>}<Pressable accessibilityRole="button" onPress={() => stop(rule)}><Text style={styles.stop}>Detener</Text></Pressable></View>
      </Panel>)}
  </Page>;
}

const styles = StyleSheet.create({
  add: { width: 30, height: 30, borderRadius: 16, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }, intro: { gap: 9 }, empty: { alignItems: 'center', gap: 12, paddingVertical: 26 }, card: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13 }, icon: { width: 38, height: 38, borderRadius: 14, backgroundColor: C.raised, alignItems: 'center', justifyContent: 'center' }, details: { flex: 1, gap: 4 }, name: { color: C.text, fontSize: 14, fontWeight: '700' }, trailing: { alignItems: 'flex-end', gap: 7 }, amount: { fontSize: 13, fontWeight: '700' }, stop: { color: C.coral, fontSize: 12, fontWeight: '600' }, button: { backgroundColor: C.lime, minHeight: 42, paddingHorizontal: 20, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }, buttonText: { color: '#11160D', fontWeight: '700' },
});
