import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '@/constants/theme';
import { listTrash, purgeTransaction, restoreTransaction, Transaction } from '@/database';
import { Page, Panel, Title, ui } from '@/components/finance-ui';
import { useCurrency } from '@/services/currency-context';

export default function TrashScreen() {
  const { formatBase, formatOriginal, currency } = useCurrency();
  const [items, setItems] = useState<Transaction[]>([]);
  const refresh = useCallback(() => { listTrash().then(setItems).catch(() => {}); }, []);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  const restore = async (item: Transaction) => { await restoreTransaction(item.id); refresh(); };
  const purge = (item: Transaction) => Alert.alert('Eliminar definitivamente', `¿Eliminar “${item.description || item.category}” de forma permanente?`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: () => purgeTransaction(item.id).then(refresh) },
  ]);

  return <Page>
    <Title>Papelera</Title>
    <Text style={ui.muted}>Los movimientos eliminados se conservan aquí hasta que los restaures o elimines definitivamente.</Text>
    {items.length === 0 ? <Panel style={styles.empty}><MaterialCommunityIcons name="trash-can-outline" size={28} color={C.muted}/><Text style={ui.text}>La papelera está vacía</Text></Panel> : items.map(item => <Panel key={item.id} style={styles.item}>
      <View style={styles.details}><Text style={styles.name}>{item.description || item.category}</Text><Text style={ui.muted}>{item.category} · {item.date}</Text><Text style={styles.amount}>{formatBase(item.amount)}</Text>{item.currency !== currency && <Text style={ui.muted}>{formatOriginal(item.original_amount, item.currency)}</Text>}</View>
      <View style={styles.actions}><Pressable accessibilityRole="button" onPress={() => restore(item)} style={styles.restore}><MaterialCommunityIcons name="backup-restore" size={17} color={C.lime}/><Text style={styles.restoreText}>Restaurar</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Eliminar definitivamente" onPress={() => purge(item)}><MaterialCommunityIcons name="delete-forever-outline" size={20} color={C.coral}/></Pressable></View>
    </Panel>)}
  </Page>;
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: 12, paddingVertical: 30 }, item: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: 14 }, details: { flex: 1, gap: 5 }, name: { color: C.text, fontSize: 14, fontWeight: '700' }, amount: { color: C.muted, fontSize: 13 }, actions: { alignItems: 'center', gap: 12 }, restore: { flexDirection: 'row', alignItems: 'center', gap: 4 }, restoreText: { color: C.lime, fontSize: 12, fontWeight: '700' },
});
