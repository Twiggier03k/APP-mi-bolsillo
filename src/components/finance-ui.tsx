import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import { PropsWithChildren, ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C } from '@/constants/theme';

export function money(cents: number) {
  return `${new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(cents / 100)} $`;
}

export function Page({ children, scroll = true }: PropsWithChildren<{ scroll?: boolean }>) {
  const pathname = usePathname();
  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader />
      {scroll
        ? <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>{children}</ScrollView>
        : <View style={s.content}>{children}</View>}
      <BottomBar pathname={pathname} />
    </SafeAreaView>
  );
}

export function AppHeader() {
  return <View style={s.header}>
    <Pressable accessibilityRole="button" accessibilityLabel="Abrir menú" style={({ pressed }) => [s.round, pressed && s.pressed]} onPress={() => router.push('/explore')}>
      <MaterialCommunityIcons name="menu" size={19} color={C.text} />
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Abrir menú" onPress={() => router.push('/explore')} style={s.avatar}><Text style={s.avatarText}>J</Text></Pressable>
    <Text style={s.brand}>Mi bolsillo</Text>
    <View style={{ flex: 1 }} />
    <Pressable accessibilityRole="button" accessibilityLabel="Ver movimientos" style={({ pressed }) => [s.headerIcon, pressed && s.pressed]} onPress={() => router.push('/history')}>
      <MaterialCommunityIcons name="magnify" size={17} color={C.text} />
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Ver presupuestos y avisos" style={({ pressed }) => [s.headerIcon, pressed && s.pressed]} onPress={() => router.push('/budgets')}>
      <MaterialCommunityIcons name="bell-outline" size={16} color={C.text} />
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Abrir menú" onPress={() => router.push('/explore')} style={s.avatar}><Text style={s.avatarText}>J</Text></Pressable>
  </View>;
}

export function Title({ children, right }: PropsWithChildren<{ right?: ReactNode }>) {
  return <View style={s.titleRow}><Text style={s.title}>{children}</Text>{right}</View>;
}

export function Panel({ children, style }: PropsWithChildren<{ style?: object }>) {
  return <View style={[s.panel, style]}>{children}</View>;
}

export function BottomBar({ pathname }: { pathname: string }) {
  const items = [
    { path: '/', label: 'Finanzas', icon: 'currency-usd' },
    { path: '/history', label: 'Movimientos', icon: 'swap-vertical' },
    { path: '/budgets', label: 'Presupuestos', icon: 'percent-outline' },
    { path: '/statistics', label: 'Estadísticas', icon: 'chart-bar' },
  ] as const;
  return (
    <View style={s.bar}>
      {items.map(item => {
        const active = pathname === item.path
          || (pathname === '/index' && item.path === '/')
          || (pathname.startsWith('/transaction') && item.path === '/history')
          || (pathname.startsWith('/budget') && item.path === '/budgets');
        return <Pressable key={item.path} accessibilityRole="tab" accessibilityState={{ selected: active }} style={({ pressed }) => [s.tab, pressed && s.pressed]} onPress={() => router.replace(item.path as never)}>
          <View style={[s.tabIcon, active && s.tabIconActive]}><MaterialCommunityIcons name={item.icon} size={18} color={active ? C.lime : C.muted} /></View>
          <Text style={[s.tabLabel, active && s.tabLabelActive]}>{item.label}</Text>
        </Pressable>;
      })}
    </View>
  );
}

export const ui = StyleSheet.create({
  text: { color: C.text, fontSize: 15 },
  muted: { color: C.muted, fontSize: 13 },
  lime: { color: C.lime },
  row: { flexDirection: 'row', alignItems: 'center' },
  button: { backgroundColor: C.lime, borderRadius: 15, minHeight: 52, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  buttonText: { color: '#11160D', fontWeight: '800', fontSize: 14 },
  outline: { borderWidth: 1, borderColor: C.border, borderRadius: 15, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { height: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16 },
  round: { width: 27, height: 27, borderRadius: 14, backgroundColor: '#222222', alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 21, height: 21, borderRadius: 11, backgroundColor: '#D8CEFF', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#19151F', fontSize: 11, fontWeight: '800' },
  brand: { fontSize: 13, color: C.text, fontWeight: '600' },
  headerIcon: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#181818', alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 108, gap: 14, width: '100%', maxWidth: 600, alignSelf: 'center' },
  titleRow: { minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 3 },
  title: { fontSize: 25, fontWeight: '700', color: C.text, letterSpacing: -0.7 },
  panel: { borderRadius: 17, backgroundColor: C.surface, padding: 16 },
  bar: { position: 'absolute', bottom: 7, left: 12, right: 12, minHeight: 61, borderRadius: 23, borderWidth: 1, borderColor: '#292929', backgroundColor: '#111111', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 4, paddingTop: 4, paddingBottom: 4 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 1, minHeight: 52 },
  tabIcon: { width: 37, height: 29, alignItems: 'center', justifyContent: 'center', borderRadius: 15 },
  tabIconActive: { backgroundColor: '#303431' },
  tabLabel: { fontSize: 10, color: '#858C86', fontWeight: '500' },
  tabLabelActive: { color: C.text, fontWeight: '700' },
  pressed: { opacity: 0.78, transform: [{ scale: 0.98 }] },
});
