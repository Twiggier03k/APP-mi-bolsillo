import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C } from '@/constants/theme';
import { listBudgets, saveBudget } from '@/database';
import { AppHeader, BottomBar, ui } from '@/components/finance-ui';

const categories = ['Comida', 'Transporte', 'Salud', 'Ocio', 'Hogar', 'Otros'];
const currentMonth = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
};

export default function BudgetForm() {
  const pathname = usePathname();
  const [category, setCategory] = useState('Comida');
  const [limit, setLimit] = useState('');
  const [month, setMonth] = useState(currentMonth());

  const submit = async () => {
    const amount = Number(limit.replace(',', '.'));
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert('Límite inválido', 'Ingresa un límite mayor a cero.');
      return;
    }
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      Alert.alert('Periodo inválido', 'Usa el formato AAAA-MM.');
      return;
    }
    try {
      const existing = await listBudgets();
      if (existing.some(budget => budget.category === category && budget.month === month)) {
        Alert.alert('Presupuesto existente', 'Ya tienes un presupuesto para esa categoría y mes.');
        return;
      }
      await saveBudget({ category, limit_amount: Math.round(amount * 100), month });
      router.back();
    } catch {
      Alert.alert('No se pudo guardar', 'Revisa los datos e inténtalo de nuevo.');
    }
  };

  return <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
    <AppHeader />
    <ScrollView style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.top}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cerrar" onPress={() => router.back()} style={styles.close}><MaterialCommunityIcons name="close" size={19} color={C.text} /></Pressable>
        <Text style={styles.title}>Nuevo presupuesto</Text>
        <View style={{ width: 34 }} />
      </View>
      <Text style={styles.label}>Categoría</Text>
      <View style={styles.chips}>{categories.map(item => <Pressable key={item} onPress={() => setCategory(item)} style={[styles.chip, category === item && styles.active]}><Text style={{ color: category === item ? '#11160D' : C.text, fontSize: 12, fontWeight: '600' }}>{item}</Text></Pressable>)}</View>
      <Text style={styles.label}>Límite mensual</Text>
      <View style={styles.amountField}><Text style={styles.currency}>$</Text><TextInput value={limit} onChangeText={setLimit} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={C.muted} style={styles.amountInput}/><Text style={styles.currencyCode}>MXN</Text></View>
      <Text style={styles.label}>Periodo</Text>
      <TextInput value={month} onChangeText={setMonth} placeholder="AAAA-MM" placeholderTextColor={C.muted} style={styles.input} maxLength={7}/>
      <Pressable onPress={submit} style={({ pressed }) => [ui.button, pressed && styles.pressed]}><Text style={ui.buttonText}>Guardar presupuesto</Text></Pressable>
    </ScrollView>
    <BottomBar pathname={pathname}/>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg }, page: { flex: 1, backgroundColor: C.bg },
  content: { padding: 18, paddingTop: 24, paddingBottom: 116, gap: 14, maxWidth: 600, width: '100%', alignSelf: 'center' },
  top: { height: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }, close: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  title: { color: C.text, fontWeight: '700', fontSize: 20, letterSpacing: -0.4 }, label: { color: C.text, fontWeight: '700', fontSize: 12, marginTop: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, chip: { backgroundColor: C.surface, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 }, active: { backgroundColor: C.lime },
  amountField: { minHeight: 53, borderRadius: 14, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border }, currency: { color: C.text, fontSize: 18, fontWeight: '700' }, amountInput: { flex: 1, color: C.text, fontSize: 17, fontWeight: '600', padding: 0 }, currencyCode: { color: C.muted, fontSize: 11, fontWeight: '600' },
  input: { backgroundColor: C.surface, color: C.text, minHeight: 49, borderRadius: 14, paddingHorizontal: 15, borderWidth: 1, borderColor: C.border }, pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
});
