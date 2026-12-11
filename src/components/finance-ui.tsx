import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { router, usePathname } from 'expo-router';
import { memo, PropsWithChildren, ReactNode, useContext, useEffect, useState } from 'react';
import { Image, LayoutChangeEvent, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C } from '@/constants/theme';
import { InPagerContext, TabPath } from './pager-context';
import { requestTabNavigation } from '@/services/tab-navigation';
import { getUnreadAppNotificationCount, subscribeToAppNotifications } from '@/services/app-notifications';
import { useAuth } from '@/services/auth-context';

let moneyFormatter: Intl.NumberFormat | undefined;
export function money(cents: number) {
  // Build the formatter once; constructing it per call is expensive and this is
  // the default amount formatter for budget alerts.
  moneyFormatter ??= new Intl.NumberFormat('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${moneyFormatter.format(cents / 100)} $`;
}

export function Page({ children, scroll = true }: PropsWithChildren<{ scroll?: boolean }>) {
  const pathname = usePathname();
  const inPager = useContext(InPagerContext);
  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader />
      {scroll
        ? <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>{children}</ScrollView>
        : <View style={[s.content, s.fixedContent]}>{children}</View>}
      {!inPager && pathname !== '/explore' && pathname !== '/profile' && <BottomBar pathname={pathname} />}
    </SafeAreaView>
  );
}

export const AppHeader = memo(function AppHeader() {
  const { account } = useAuth();
  const pathname = usePathname();
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const openHeaderRoute = (destination: '/explore' | '/profile') => {
    if (pathname === destination) return;
    if (pathname === '/explore' || pathname === '/profile') {
      router.replace(destination);
      return;
    }
    router.push(destination);
  };
  useEffect(() => {
    const refreshCount = () => { getUnreadAppNotificationCount().then(setUnreadNotifications).catch(() => {}); };
    refreshCount();
    return subscribeToAppNotifications(refreshCount);
  }, []);
  return <View style={s.header}>
    <Pressable accessibilityRole="button" accessibilityLabel="Abrir menú" style={({ pressed }) => [s.round, pressed && s.pressed]} onPress={() => openHeaderRoute('/explore')}>
      <MaterialCommunityIcons name="menu" size={19} color={C.text} />
    </Pressable>
    <Text style={s.brand}>Mi bolsillo</Text>
    <View style={{ flex: 1 }} />
    <Pressable accessibilityRole="button" accessibilityLabel="Buscar movimientos" style={({ pressed }) => [s.headerIcon, pressed && s.pressed]} onPress={() => router.push('/search')}>
      <MaterialCommunityIcons name="magnify" size={18} color={C.text} />
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={`Ver notificaciones${unreadNotifications ? `, ${unreadNotifications} sin leer` : ''}`} style={({ pressed }) => [s.headerIcon, pressed && s.pressed]} onPress={() => router.push('/notifications')}>
      <MaterialCommunityIcons name="bell-outline" size={18} color={C.text} />
      {unreadNotifications > 0 && <View style={s.notificationBadge}><Text style={s.notificationBadgeText}>{unreadNotifications > 9 ? '9+' : unreadNotifications}</Text></View>}
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={`Abrir perfil${account ? ` · ${account.name}` : ''}`} onPress={() => openHeaderRoute('/profile')} style={({ pressed }) => [s.avatar, pressed && s.pressed]}>
      {account?.avatarUri ? <Image source={{ uri: account.avatarUri }} style={s.avatarImage} /> : <Text style={s.avatarText}>{account?.name.trim().charAt(0).toUpperCase() || 'M'}</Text>}
    </Pressable>
  </View>;
});

export function Title({ children, right }: PropsWithChildren<{ right?: ReactNode }>) {
  return <View style={s.titleRow}><Text style={s.title}>{children}</Text>{right}</View>;
}

export function Panel({ children, style }: PropsWithChildren<{ style?: object }>) {
  return <View style={[s.panel, style]}>{children}</View>;
}

const TABS = [
  { path: '/', label: 'Finanzas', icon: 'currency-usd' },
  { path: '/history', label: 'Movimientos', icon: 'swap-vertical' },
  { path: '/budgets', label: 'Presupuestos', icon: 'percent-outline' },
  { path: '/statistics', label: 'Estadísticas', icon: 'chart-bar' },
] as const;

const PAD = 5;
const SPRING = { damping: 16, stiffness: 260, mass: 0.9 };
let lastIndex = 0;

function activeIndexOf(pathname: string) {
  return TABS.findIndex(item => pathname === item.path
    || (pathname === '/index' && item.path === '/')
    || (pathname.startsWith('/transaction') && item.path === '/history')
    || (pathname.startsWith('/budget') && item.path === '/budgets'));
}

export function BottomBar({ pathname }: { pathname: string }) {
  const navigateToTab = useContext(InPagerContext);
  const active = activeIndexOf(pathname);
  const itemW = useSharedValue(0);
  const x = useSharedValue(lastIndex);
  const stretch = useSharedValue(1);
  const press = useSharedValue(1);
  const show = useSharedValue(active >= 0 ? 1 : 0);

  useEffect(() => {
    if (active < 0) {
      show.value = withTiming(0, { duration: 150 });
      return;
    }
    show.value = withTiming(1, { duration: 150 });
    if (x.value !== active) {
      stretch.value = withSequence(withTiming(1.18, { duration: 110 }), withSpring(1, { damping: 10, stiffness: 200 }));
      x.value = withSpring(active, SPRING);
    }
    lastIndex = active;
  }, [active, press, show, stretch, x]);

  const lensStyle = useAnimatedStyle(() => ({
    width: itemW.value,
    opacity: show.value,
    transform: [
      { translateX: x.value * itemW.value },
      { scaleX: stretch.value * press.value },
      { scaleY: press.value * (1 - (stretch.value - 1) * 0.55) },
    ],
  }));

  const onLayout = (event: LayoutChangeEvent) => {
    itemW.set((event.nativeEvent.layout.width - PAD * 2) / TABS.length);
  };

  return (
    <View style={s.bar} onLayout={onLayout}>
      <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={s.barTint} />
      <Animated.View pointerEvents="none" style={[s.lens, lensStyle]}>
        <View style={s.lensShine} />
      </Animated.View>
      {TABS.map((item, index) => {
        const on = index === active;
        return <Pressable
          key={item.path}
          accessibilityRole="tab"
          accessibilityState={{ selected: on }}
          style={s.tab}
          onPressIn={() => { press.value = withSpring(1.1, { damping: 14, stiffness: 300 }); }}
          onPressOut={() => { press.value = withSpring(1, { damping: 12, stiffness: 260 }); }}
          onPress={() => {
            const path = item.path as TabPath;
            if (navigateToTab) {
              navigateToTab(path);
              router.back();
            } else if (requestTabNavigation(path)) {
              router.back();
            } else {
              router.replace(path as never);
            }
          }}
        >
          <MaterialCommunityIcons name={item.icon} size={24} color={on ? C.lime : C.muted} />
          <Text style={[s.tabLabel, on && s.tabLabelActive]}>{item.label}</Text>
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
  header: { height: 56, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 16 },
  round: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#181818', alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 38, height: 38, borderRadius: 19, overflow: 'hidden', backgroundColor: '#D8CEFF', alignItems: 'center', justifyContent: 'center' },
  avatarImage: { width: '100%', height: '100%' },
  avatarText: { color: '#19151F', fontSize: 17, fontWeight: '800' },
  brand: { fontSize: 16, color: C.text, fontWeight: '700' },
  headerIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#181818', alignItems: 'center', justifyContent: 'center', position: 'relative' }, notificationBadge: { position: 'absolute', top: -2, right: -2, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: C.coral, borderWidth: 1, borderColor: C.bg }, notificationBadgeText: { color: '#111', fontSize: 9, lineHeight: 12, fontWeight: '800' },
  content: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 108, gap: 14, width: '100%', maxWidth: 600, alignSelf: 'center' },
  fixedContent: { flex: 1, paddingBottom: 0 },
  titleRow: { minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 3 },
  title: { fontSize: 25, fontWeight: '700', color: C.text, letterSpacing: -0.7 },
  panel: { borderRadius: 17, backgroundColor: C.surface, padding: 16 },
  bar: { position: 'absolute', bottom: 7, left: 12, right: 12, height: 64, borderRadius: 32, overflow: 'hidden', borderWidth: 1, borderColor: '#292929', flexDirection: 'row', alignItems: 'center', padding: PAD },
  barTint: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(17,17,17,0.6)' },
  lens: { position: 'absolute', top: PAD, left: PAD, height: 54, borderRadius: 27, backgroundColor: 'rgba(48,52,49,0.88)', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 4 },
  lensShine: { position: 'absolute', top: 1, left: 14, right: 14, height: 1, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.14)' },
  tab: { flex: 1, height: 54, alignItems: 'center', justifyContent: 'center', gap: 2 },
  tabLabel: { fontSize: 11, color: '#858C86', fontWeight: '600' },
  tabLabelActive: { color: C.text, fontWeight: '700' },
  pressed: { opacity: 0.78, transform: [{ scale: 0.98 }] },
});
