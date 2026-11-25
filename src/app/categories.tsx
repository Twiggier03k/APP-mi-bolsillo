import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { C } from '@/constants/theme';
import { addCategory, Category, deactivateCategory, Kind, listCategories } from '@/database';
import { Page, Panel, Title, ui } from '@/components/finance-ui';

export default function CategoriesScreen() {
  const [kind, setKind] = useState<Kind>('expense');
  const [name, setName] = useState('');
  const [rows, setRows] = useState<Category[]>([]);
  const refresh = useCallback(() => { listCategories(kind).then(setRows).catch(() => {}); }, [kind]);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  const create = async () => {
    const trimmed = name.trim();
    if (!trimmed || trimmed.length > 32) { Alert.alert('Nombre inválido', 'Escribe un nombre de hasta 32 caracteres.'); return; }
    try { await addCategory(trimmed, kind); setName(''); refresh(); }
    catch (error) { Alert.alert('No se pudo agregar', error instanceof Error ? error.message : 'Inténtalo de nuevo.'); }
  };
  const remove = (category: Category) => Alert.alert('Quitar categoría', `¿Quitar “${category.name}” de las opciones? Los movimientos existentes se conservarán.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Quitar', style: 'destructive', onPress: () => deactivateCategory(category.id).then(refresh) },
  ]);

  return <Page>
    <Title>Categorías</Title>
    <View style={styles.segment}>{(['expense', 'income'] as const).map(value => <Pressable key={value} onPress={() => setKind(value)} style={[styles.segmentItem, value === kind && styles.selected]}><Text style={{ color: value === kind ? '#111' : C.text, fontWeight: '700' }}>{value === 'expense' ? 'Gastos' : 'Ingresos'}</Text></Pressable>)}</View>
    <Panel style={styles.addPanel}><Text style={ui.text}>Agregar categoría</Text><View style={styles.addRow}><TextInput value={name} onChangeText={setName} maxLength={32} placeholder="Ej. Veterinario" placeholderTextColor={C.muted} style={styles.input}/><Pressable accessibilityRole="button" accessibilityLabel="Agregar categoría" onPress={create} style={styles.add}><MaterialCommunityIcons name="plus" size={20} color="#111"/></Pressable></View></Panel>
    <Text style={ui.muted}>Predeterminadas y personalizadas</Text>
    {rows.map(category => <Panel key={category.id} style={styles.row}><View style={{ flex: 1 }}><Text style={styles.name}>{category.name}</Text><Text style={ui.muted}>{category.is_default ? 'Predeterminada' : 'Personalizada'}</Text></View>{!category.is_default && <Pressable accessibilityRole="button" accessibilityLabel={`Quitar ${category.name}`} onPress={() => remove(category)}><MaterialCommunityIcons name="trash-can-outline" size={19} color={C.coral}/></Pressable>}</Panel>)}
  </Page>;
}

const styles = StyleSheet.create({
  segment: { height: 44, borderRadius: 14, padding: 3, backgroundColor: C.surface, flexDirection: 'row' }, segmentItem: { flex: 1, borderRadius: 11, alignItems: 'center', justifyContent: 'center' }, selected: { backgroundColor: C.lime }, addPanel: { gap: 12 }, addRow: { flexDirection: 'row', gap: 8 }, input: { flex: 1, minHeight: 48, backgroundColor: C.bg, color: C.text, borderWidth: 1, borderColor: C.border, borderRadius: 13, paddingHorizontal: 13 }, add: { width: 48, height: 48, borderRadius: 14, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }, row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13 }, name: { color: C.text, fontWeight: '700', marginBottom: 3 },
});
