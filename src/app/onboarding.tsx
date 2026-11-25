import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C } from '@/constants/theme';
import { CURRENCIES, CurrencyCode, useCurrency } from '@/services/currency-context';
import { useAuth } from '@/services/auth-context';
import { setSetting } from '@/database';

export default function OnboardingScreen() {
  const { currency, rates, setCurrency, toBaseMinor } = useCurrency();
  const { completeSetup } = useAuth();
  const [step, setStep] = useState(0);
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>(currency);
  const [startingBalance, setStartingBalance] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const continueToBalance = async () => {
    setError('');
    try {
      await setCurrency(selectedCurrency);
      setStep(1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo guardar la moneda.');
    }
  };

  const finish = async (amount = startingBalance) => {
    const parsed = amount.trim() ? Number(amount.replace(',', '.')) : 0;
    if (!Number.isFinite(parsed) || parsed < 0) { setError('Escribe un saldo válido o déjalo en cero.'); return; }
    setBusy(true);
    setError('');
    try {
      const baseMinor = toBaseMinor(parsed, selectedCurrency);
      await setSetting('opening_balance', String(baseMinor));
      await completeSetup();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo guardar la configuración.');
    } finally { setBusy(false); }
  };

  return <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <View style={styles.wrap}>
        <View style={styles.brand}><View style={styles.logo}><MaterialCommunityIcons name="wallet-outline" size={18} color="#161616" /></View><Text style={styles.brandText}>Mi bolsillo</Text></View>
        <View style={styles.frame}>
          <View style={styles.frameLabel}><Text style={styles.frameTitle}>Configuración inicial</Text><Text style={styles.frameSubtitle}>Paso {step + 1} de 2</Text></View>
          <View style={styles.inner}>
            <View style={styles.progress}><View style={[styles.progressSegment, styles.progressOn]} /><View style={[styles.progressSegment, step === 1 && styles.progressOn]} /></View>
            {step === 0 ? <>
              <Text style={styles.heading}>¿Qué moneda usas?</Text>
              <Text style={styles.subtitle}>La aplicaremos a balances, movimientos y presupuestos. Puedes cambiarla después desde el menú.</Text>
              <View style={styles.options}>
                {CURRENCIES.map(item => {
                  const available = item.code === 'MXN' || !!rates[item.code];
                  const selected = item.code === selectedCurrency;
                  return <Pressable key={item.code} disabled={!available} accessibilityRole="radio" accessibilityState={{ checked: selected, disabled: !available }} onPress={() => setSelectedCurrency(item.code)} style={[styles.option, selected && styles.optionSelected, !available && styles.optionDisabled]}>
                    <Text style={[styles.symbol, selected && styles.optionTextSelected]}>{new Intl.NumberFormat('es-MX', { style: 'currency', currency: item.code }).formatToParts(0).find(part => part.type === 'currency')?.value ?? '$'}</Text>
                    <View style={styles.optionCopy}><Text style={[styles.code, selected && styles.optionTextSelected]}>{item.code}</Text><Text numberOfLines={1} style={[styles.currencyName, selected && styles.optionTextSelected]}>{item.name}</Text></View>
                    {selected && <MaterialCommunityIcons name="check-circle" size={18} color="#111" />}
                  </Pressable>;
                })}
              </View>
            </> : <>
              <Text style={styles.heading}>¿Con cuánto empiezas?</Text>
              <Text style={styles.subtitle}>El saldo inicial se sumará al balance, pero no aparecerá como ingreso en tus estadísticas.</Text>
              <Text style={styles.label}>Saldo inicial · {selectedCurrency}</Text>
              <View style={styles.balanceBox}><Text style={styles.currencyMark}>{new Intl.NumberFormat('es-MX', { style: 'currency', currency: selectedCurrency }).formatToParts(0).find(part => part.type === 'currency')?.value ?? '$'}</Text><TextInput value={startingBalance} onChangeText={setStartingBalance} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={C.muted} accessibilityLabel={`Saldo inicial en ${selectedCurrency}`} style={styles.amountInput} /></View>
              <Text style={styles.localNote}><MaterialCommunityIcons name="database-lock-outline" size={15} color={C.muted} /> Tus datos financieros se guardan localmente en este dispositivo.</Text>
            </>}
            {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
            <View style={styles.actions}>
              {step === 1 && <Pressable onPress={() => { setStep(0); setError(''); }} style={styles.back}><Text style={styles.backText}>Atrás</Text></Pressable>}
              {step === 0
                ? <Pressable onPress={continueToBalance} style={[styles.next, { flex: 1 }]}><Text style={styles.nextText}>Continuar</Text><MaterialCommunityIcons name="arrow-right" size={18} color="#111" /></Pressable>
                : <Pressable disabled={busy} onPress={() => finish()} style={[styles.next, { flex: 1 }, busy && styles.disabled]}><Text style={styles.nextText}>{busy ? 'Guardando…' : 'Terminar'}</Text>{!busy && <MaterialCommunityIcons name="check" size={18} color="#111" />}</Pressable>}
            </View>
            {step === 1 && <Pressable disabled={busy} onPress={() => finish('0')} style={styles.skip}><Text style={styles.skipText}>Empezar con saldo cero</Text></Pressable>}
          </View>
        </View>
      </View>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg }, scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 24 }, wrap: { width: '100%', maxWidth: 440, alignSelf: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18, marginLeft: 4 }, logo: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: C.purple }, brandText: { color: C.text, fontSize: 15, fontWeight: '700' },
  frame: { borderRadius: 24, padding: 8, backgroundColor: C.lime }, frameLabel: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6, paddingBottom: 8 }, frameTitle: { color: '#111', fontSize: 13, fontWeight: '800' }, frameSubtitle: { color: '#111', fontSize: 12, fontWeight: '600', opacity: 0.72 }, inner: { borderRadius: 18, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 18, backgroundColor: C.bg },
  progress: { flexDirection: 'row', gap: 6, marginBottom: 20 }, progressSegment: { flex: 1, height: 4, borderRadius: 3, backgroundColor: C.border }, progressOn: { backgroundColor: C.lime }, heading: { color: C.text, fontSize: 24, lineHeight: 29, fontWeight: '800', letterSpacing: -0.5 }, subtitle: { color: C.muted, fontSize: 13, lineHeight: 19, marginTop: 6, marginBottom: 19 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, option: { width: '48%', minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 11, borderRadius: 15, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.surface }, optionSelected: { borderColor: C.lime, backgroundColor: C.lime }, optionDisabled: { opacity: 0.4 }, symbol: { minWidth: 22, color: C.text, fontSize: 18, fontWeight: '800' }, optionCopy: { flex: 1, minWidth: 0 }, code: { color: C.text, fontSize: 13, fontWeight: '800' }, currencyName: { color: C.muted, fontSize: 10, marginTop: 2 }, optionTextSelected: { color: '#111' },
  label: { color: C.muted, fontSize: 12, fontWeight: '600', marginBottom: 7 }, balanceBox: { minHeight: 80, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 15, borderRadius: 15, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.surface }, currencyMark: { color: C.muted, fontSize: 23, fontWeight: '800' }, amountInput: { flex: 1, color: C.text, fontSize: 28, fontWeight: '800', textAlign: 'right', paddingVertical: 12 }, localNote: { flexDirection: 'row', color: C.muted, fontSize: 11, lineHeight: 16, marginTop: 13 },
  error: { color: C.coral, fontSize: 12, lineHeight: 17, marginTop: 12 }, actions: { flexDirection: 'row', gap: 9, marginTop: 22 }, back: { minWidth: 80, minHeight: 49, alignItems: 'center', justifyContent: 'center', borderRadius: 14, borderWidth: 1.5, borderColor: C.border }, backText: { color: C.text, fontSize: 13, fontWeight: '700' }, next: { minHeight: 49, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, backgroundColor: C.lime }, nextText: { color: '#111', fontSize: 14, fontWeight: '800' }, disabled: { opacity: 0.7 }, skip: { alignItems: 'center', paddingVertical: 13, marginTop: 4 }, skipText: { color: C.muted, fontSize: 12, fontWeight: '600' },
});
