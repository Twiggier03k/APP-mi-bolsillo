import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '@/constants/theme';
import { Page, Panel, Title } from '@/components/finance-ui';
import { requestTabNavigation } from '@/services/tab-navigation';

const links = [
  { label: 'Mi perfil', path: '/profile', icon: 'account-circle-outline' },
  { label: 'Finanzas', path: '/', icon: 'wallet-outline' },
  { label: 'Movimientos', path: '/history', icon: 'swap-vertical' },
  { label: 'Movimientos recurrentes', path: '/recurring', icon: 'calendar-sync' },
  { label: 'Categorías', path: '/categories', icon: 'shape-outline' },
  { label: 'Papelera', path: '/trash', icon: 'trash-can-outline' },
  { label: 'Moneda preferida', path: '/currency', icon: 'currency-usd' },
  { label: 'Presupuestos', path: '/budgets', icon: 'chart-box-outline' },
  { label: 'Estadísticas', path: '/statistics', icon: 'chart-bar' },
] as const;
const tabPaths = ['/', '/history', '/budgets', '/statistics'] as const;

export default function Menu() {
  return <Page>
    <Title right={<Pressable accessibilityRole="button" accessibilityLabel="Volver" onPress={() => router.back()} style={styles.back}><MaterialCommunityIcons name="arrow-left" size={20} color={C.text} /></Pressable>}>Menú</Title>
    <Panel style={styles.panel}>
      {links.map(({ label, path, icon }) => <Pressable
        key={path}
        accessibilityRole="button"
        onPress={() => {
          if (tabPaths.includes(path as typeof tabPaths[number]) && requestTabNavigation(path as typeof tabPaths[number])) {
            router.back();
            return;
          }
          router.replace(path as never);
        }}
        style={({ pressed }) => [styles.item, pressed && styles.pressed]}
      >
        <View style={styles.leading}>
          <View style={styles.iconBox}><MaterialCommunityIcons name={icon} size={19} color={C.lime} /></View>
          <Text style={styles.text}>{label}</Text>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={20} color={C.muted} />
      </Pressable>)}
    </Panel>
  </Page>;
}

const styles = StyleSheet.create({
  back: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  panel: { gap: 2 },
  item: { minHeight: 54, borderBottomWidth: 1, borderBottomColor: C.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  leading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: C.raised },
  text: { color: C.text, fontSize: 14, fontWeight: '600' },
  pressed: { opacity: 0.72 },
});
