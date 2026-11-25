import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { C } from '@/constants/theme';
import { useCurrency } from '@/services/currency-context';

type Props = { spent: number; limit: number; monthName: string; hasBudgets: boolean; active?: boolean; progressRatio?: number; message?: string };
const clamp = (value: number) => Math.max(0, Math.min(100, value));
function mixColor(start: string, end: string, amount: number) {
  const channels = [1, 3, 5].map(index => {
    const from = Number.parseInt(start.slice(index, index + 2), 16);
    const to = Number.parseInt(end.slice(index, index + 2), 16);
    return Math.round(from + (to - from) * amount).toString(16).padStart(2, '0');
  });
  return `#${channels.join('')}`;
}
function progressColor(ratio: number) {
  if (ratio <= 0.8) return mixColor(C.green, C.warning, ratio / 0.8);
  return mixColor(C.warning, C.coral, Math.min(1, (ratio - 0.8) / 0.2));
}

export default function BudgetSummaryCard({ spent, limit, monthName, hasBudgets, active = true, progressRatio, message }: Props) {
  const { formatBase } = useCurrency();
  const rotation = useSharedValue(0);
  const percent = progressRatio ?? (limit > 0 ? spent / limit : 0);
  const status = !hasBudgets || limit <= 0 ? 'empty' : percent >= 1 ? 'exceeded' : 'within';
  const fillWidth = `${clamp(percent * 100)}%` as `${number}%`;
  const backgroundColor = status === 'exceeded' ? C.coral : status === 'within' ? C.green : C.lime;
  const foreground = status === 'within' ? '#06251A' : status === 'empty' ? '#11160D' : '#241010';

  useEffect(() => {
    if (!active) { rotation.set(0); return; }
    rotation.set(0);
    rotation.set(withDelay(320, withTiming(180, { duration: 680, easing: Easing.inOut(Easing.cubic) })));
  }, [active, monthName, rotation, status, spent, limit, progressRatio]);

  const frontStyle = useAnimatedStyle(() => ({ transform: [{ perspective: 900 }, { rotateX: `${rotation.get()}deg` }] }));
  const backStyle = useAnimatedStyle(() => ({ transform: [{ perspective: 900 }, { rotateX: `${rotation.get() + 180}deg` }] }));

  return <View style={styles.container}>
    <Animated.View pointerEvents="none" style={[styles.face, styles.front, frontStyle]}>
      <Text style={styles.frontEyebrow}>LÍMITE MENSUAL · {monthName}</Text>
      <Text style={styles.frontAmount}>Preparando resumen</Text>
      <Text style={styles.frontCopy}>Revisando tus gastos y presupuestos...</Text>
    </Animated.View>
    <Animated.View style={[styles.face, backStyle, { backgroundColor }]}>
      <Text style={[styles.eyebrow, { color: foreground }]}>LÍMITE MENSUAL · {monthName}</Text>
      {!hasBudgets || limit <= 0 ? <>
        <Text style={[styles.amount, { color: foreground }]}>Sin presupuesto</Text>
        <Text style={[styles.copy, { color: foreground }]}>Crea un límite para controlar tus gastos.</Text>
      </> : <>
        <View style={styles.amountRow}>
          <Text style={[styles.amount, { color: foreground }]}>{formatBase(spent)}</Text>
          <Text style={[styles.ofAmount, { color: foreground }]}>de {formatBase(limit)}</Text>
        </View>
        <View style={styles.track}><View style={[styles.fill, { width: fillWidth, backgroundColor: progressColor(percent) }]} /></View>
        <Text style={[styles.copy, { color: foreground }]}>
          {message ?? (percent >= 1 ? `Excediste el límite por ${formatBase(spent - limit)}.` : percent >= 0.8 ? `Vas al ${Math.round(percent * 100)}%. Te quedan ${formatBase(limit - spent)}.` : `Vas bien. Te quedan ${formatBase(limit - spent)} este mes.`)}
        </Text>
      </>}
    </Animated.View>
  </View>;
}

const styles = StyleSheet.create({
  container: { minHeight: 136 },
  face: { position: 'absolute', top: 0, left: 0, right: 0, minHeight: 136, borderRadius: 16, padding: 15, justifyContent: 'center', gap: 7, backfaceVisibility: 'hidden', overflow: 'hidden' },
  front: { backgroundColor: C.lime },
  frontEyebrow: { color: '#11160D', fontSize: 10, fontWeight: '700', textTransform: 'capitalize' },
  frontAmount: { color: '#11160D', fontSize: 21, fontWeight: '800' },
  frontCopy: { color: '#30380A', fontSize: 12 },
  eyebrow: { fontSize: 10, fontWeight: '700', textTransform: 'capitalize' },
  amountRow: { flexDirection: 'row', alignItems: 'baseline', gap: 7 },
  amount: { fontSize: 25, fontWeight: '900', letterSpacing: -0.4 },
  ofAmount: { fontSize: 12, fontWeight: '700' },
  track: { height: 6, backgroundColor: 'rgba(20,20,20,0.24)', borderRadius: 4, overflow: 'hidden', marginVertical: 1 },
  fill: { height: 6, borderRadius: 4 },
  copy: { fontSize: 11, fontWeight: '600' },
});
