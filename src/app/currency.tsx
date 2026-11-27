import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '@/constants/theme';
import { Page, Panel, Title, ui } from '@/components/finance-ui';
import { CURRENCIES, CurrencyCode, useCurrency, useCurrencyRefreshing } from '@/services/currency-context';

export default function CurrencyScreen() {
  const { currency, rates, rateDate, setCurrency, refreshRates } = useCurrency();
  const refreshing = useCurrencyRefreshing();
  const [error, setError] = useState('');
  const update = async () => {
    setError('');
    try { await refreshRates(); }
    catch { setError('No se pudo consultar la API. Se conservaron los últimos tipos de cambio guardados.'); }
  };
  const choose = async (code: CurrencyCode) => {
    try { await setCurrency(code); setError(''); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'No se pudo cambiar la moneda.'); }
  };
  const selectedRate = rates[currency] ?? 1;

  return <Page>
    <Title>Moneda preferida</Title>
    <Panel style={styles.panel}>
      <Text style={ui.text}>Los balances y reportes se mostrarán convertidos a esta moneda.</Text>
      <View style={styles.options}>{CURRENCIES.map(item => {
        const available = item.code === 'MXN' || Boolean(rates[item.code]);
        return <Pressable key={item.code} disabled={!available} accessibilityRole="radio" accessibilityState={{ checked: currency === item.code, disabled: !available }} onPress={() => choose(item.code)} style={[styles.option, currency === item.code && styles.selected, !available && styles.disabled]}><Text style={[styles.code, currency === item.code && styles.selectedText]}>{item.code}</Text><Text style={[styles.name, currency === item.code && styles.selectedText]}>{item.name}</Text><MaterialCommunityIcons name={currency === item.code ? 'radiobox-marked' : 'radiobox-blank'} size={18} color={currency === item.code ? '#111' : C.muted}/></Pressable>;
      })}</View>
    </Panel>
    <Panel style={styles.ratePanel}>
      <View style={styles.rateHeader}><Text style={ui.text}>Tipo de cambio de referencia</Text><Pressable accessibilityRole="button" accessibilityLabel="Actualizar tipo de cambio" onPress={update} disabled={refreshing} style={styles.refresh}><MaterialCommunityIcons name="refresh" size={18} color={refreshing ? C.muted : C.lime}/><Text style={styles.refreshText}>{refreshing ? 'Actualizando' : 'Actualizar'}</Text></Pressable></View>
      <Text style={styles.rate}>1 {currency} = {(currency === 'MXN' ? 1 : 1 / selectedRate).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} MXN</Text>
      <Text style={ui.muted}>{rateDate ? `Última tasa disponible: ${rateDate}` : 'Conecta a internet para consultar la primera tasa.'}</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Text style={styles.source}>Fuente: Frankfurter · tasas de referencia, no cotización en tiempo real.</Text>
    </Panel>
    <Text style={ui.muted}>Los movimientos se guardan en MXN para comparar presupuestos. Al registrar un gasto o ingreso, puedes elegir su moneda original; el historial conserva ese monto y convierte los totales con la tasa más reciente disponible.</Text>
  </Page>;
}

const styles = StyleSheet.create({
  panel: { gap: 13 }, options: { gap: 7 }, option: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 11, borderRadius: 13, backgroundColor: C.bg, borderWidth: 1, borderColor: C.border }, selected: { backgroundColor: C.lime, borderColor: C.lime }, disabled: { opacity: 0.35 }, code: { color: C.text, width: 39, fontWeight: '800' }, name: { color: C.text, flex: 1, fontSize: 13 }, selectedText: { color: '#111' }, ratePanel: { gap: 10 }, rateHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }, refresh: { flexDirection: 'row', alignItems: 'center', gap: 4 }, refreshText: { color: C.lime, fontSize: 12, fontWeight: '700' }, rate: { color: C.text, fontSize: 23, fontWeight: '800' }, source: { color: C.muted, fontSize: 11 }, error: { color: C.coral, fontSize: 12 },
});
