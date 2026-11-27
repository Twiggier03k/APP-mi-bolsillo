import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { usePathname } from 'expo-router';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  runOnJS,
  SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '@/constants/theme';
import Budgets from '@/app/(tabs)/budgets';
import History from '@/app/(tabs)/history';
import Home from '@/app/(tabs)/index';
import Statistics from '@/app/(tabs)/statistics';
import { InPagerContext, PagerTabActiveContext, TabPath } from './pager-context';
import { registerTabNavigation } from '@/services/tab-navigation';

const TABS = [
  { path: '/', label: 'Finanzas', icon: 'currency-usd' },
  { path: '/history', label: 'Movimientos', icon: 'swap-vertical' },
  { path: '/budgets', label: 'Presupuestos', icon: 'percent-outline' },
  { path: '/statistics', label: 'Estadísticas', icon: 'chart-bar' },
] as const;
const SCREENS = [memo(Home), memo(History), memo(Budgets), memo(Statistics)] as const;
const N = TABS.length;
const PAD = 5;
const PARALLAX = 0.3;
const SPRING = { damping: 22, stiffness: 170, mass: 1 };

const clampIndex = (value: number) => {
  'worklet';
  return Math.max(0, Math.min(N - 1, value));
};

const rubberBand = (value: number) => {
  'worklet';
  if (value < 0) return value * 0.35;
  if (value > N - 1) return N - 1 + (value - (N - 1)) * 0.35;
  return value;
};

function indexOf(pathname: string) {
  return TABS.findIndex(tab => pathname === tab.path || (pathname === '/index' && tab.path === '/'));
}

export default function TabsPager() {
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const active = indexOf(pathname);
  const pos = useSharedValue(Math.max(active, 0));
  const goal = useSharedValue(Math.max(active, 0));
  const start = useSharedValue(0);
  const selectedIndex = useSharedValue(Math.max(active, 0));
  const previousPosition = useSharedValue(Math.max(active, 0));
  const velocity = useSharedValue(0);
  const frameCallback = useFrameCallback(useCallback(frame => {
    'worklet';
    const deltaSeconds = (frame.timeSincePreviousFrame ?? 16) / 1000;
    if (deltaSeconds > 0) {
      velocity.set((pos.get() - previousPosition.get()) / deltaSeconds);
      previousPosition.set(pos.get());
    }
  }, [pos, previousPosition, velocity]), false);
  const [selectedPage, setSelectedPage] = useState(() => Math.max(active, 0));
  const previousPathname = useRef(pathname);

  const startMotionTracking = useCallback(() => {
    previousPosition.set(pos.get());
    if (!frameCallback.isActive) frameCallback.setActive(true);
  }, [frameCallback, pos, previousPosition]);
  const stopMotionTracking = useCallback(() => {
    if (frameCallback.isActive) frameCallback.setActive(false);
    velocity.set(0);
  }, [frameCallback, velocity]);

  const markTabSelected = useCallback((target: number) => {
    setSelectedPage(target);
    selectedIndex.set(target);
    goal.set(target);
  }, [goal, selectedIndex]);

  const selectTab = useCallback((path: TabPath) => {
    const target = TABS.findIndex(tab => tab.path === path);
    if (target < 0) return;
    startMotionTracking();
    selectedIndex.set(target);
    goal.set(target);
    cancelAnimation(pos);
    pos.set(withSpring(target, SPRING, finished => {
      if (finished) {
        velocity.set(0);
        runOnJS(stopMotionTracking)();
        runOnJS(markTabSelected)(target);
      }
    }));
  }, [goal, markTabSelected, pos, selectedIndex, startMotionTracking, stopMotionTracking, velocity]);

  useEffect(() => {
    return registerTabNavigation(selectTab);
  }, [selectTab]);

  useEffect(() => {
    const previous = previousPathname.current;
    previousPathname.current = pathname;
    if (active < 0 || ['/transaction/new', '/budget/new', '/explore'].includes(previous)) return;
    if (selectedIndex.get() !== active) selectTab(TABS[active].path);
  }, [active, pathname, selectTab, selectedIndex]);

  const pan = Gesture.Pan()
    .activeOffsetX([-14, 14])
    .failOffsetY([-14, 14])
    .onStart(event => {
      cancelAnimation(pos);
      runOnJS(startMotionTracking)();
      start.set(pos.get() + event.translationX / width);
    })
    .onUpdate(event => {
      pos.set(rubberBand(start.get() - event.translationX / width));
    })
    .onEnd(event => {
      const velocityInPages = -event.velocityX / width;
      const target = clampIndex(Math.round(pos.get() + velocityInPages * 0.18));
      goal.set(target);
      pos.set(withSpring(target, { ...SPRING, velocity: velocityInPages }, finished => {
        if (finished) {
          velocity.set(0);
          runOnJS(stopMotionTracking)();
          runOnJS(markTabSelected)(target);
        }
      }));
    });

  return (
    <View style={styles.root}>
      <GestureDetector gesture={pan}>
        <View style={styles.pages}>
          {SCREENS.map((Screen, index) => (
            <PagerPage key={TABS[index].path} index={index} pos={pos} width={width} navigateToTab={selectTab} isActive={selectedPage === index}>
              <Screen />
            </PagerPage>
          ))}
        </View>
      </GestureDetector>
      <PagerBar pos={pos} velocity={velocity} onMotionStart={startMotionTracking} onMotionEnd={stopMotionTracking} onSelectTab={selectTab} onTabSettled={markTabSelected} />
    </View>
  );
}

function PagerPage({ index, pos, width, children, navigateToTab, isActive }: { index: number; pos: SharedValue<number>; width: number; children: React.ReactNode; navigateToTab: (path: TabPath) => void; isActive: boolean }) {
  const pageStyle = useAnimatedStyle(() => {
    const distance = index - pos.get();
    const absoluteDistance = Math.abs(distance);
    if (absoluteDistance >= 1) {
      return {
        opacity: 0,
        zIndex: index,
        shadowOpacity: 0,
        elevation: 0,
        transform: [{ translateX: distance > 0 ? width * 2 : -width * 2 }],
      };
    }
    return {
      opacity: 1,
      zIndex: index,
      shadowOpacity: distance > 0 ? 0.4 * Math.min(1, distance) : 0,
      elevation: distance > 0 ? 10 : 0,
      transform: [{ translateX: distance >= 0 ? distance * width : distance * width * PARALLAX }],
    };
  });

  const dimStyle = useAnimatedStyle(() => {
    const distance = index - pos.get();
    return { opacity: distance < 0 ? Math.min(0.5, -distance * 0.5) : 0 };
  });

  return (
    <Animated.View style={[styles.page, pageStyle]}>
      <PagerTabActiveContext.Provider value={isActive}>
        <InPagerContext.Provider value={navigateToTab}>{children}</InPagerContext.Provider>
      </PagerTabActiveContext.Provider>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim, dimStyle]} />
    </Animated.View>
  );
}

function PagerBar({ pos, velocity, onMotionStart, onMotionEnd, onSelectTab, onTabSettled }: { pos: SharedValue<number>; velocity: SharedValue<number>; onMotionStart: () => void; onMotionEnd: () => void; onSelectTab: (path: TabPath) => void; onTabSettled: (index: number) => void }) {
  const insets = useSafeAreaInsets();
  const itemW = useSharedValue(0);
  const press = useSharedValue(1);
  const dragStart = useSharedValue(0);
  const touchStartX = useSharedValue(0);
  const [current, setCurrent] = useState(() => Math.round(pos.get()));

  const barPan = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .failOffsetY([-12, 12])
    .onStart(event => {
      cancelAnimation(pos);
      runOnJS(onMotionStart)();
      dragStart.set(pos.get());
      touchStartX.set(event.x);
    })
    .onUpdate(event => {
      const width = itemW.get();
      if (width > 0) pos.set(rubberBand(dragStart.get() + (event.x - touchStartX.get()) / width));
    })
    .onEnd(event => {
      const width = itemW.get();
      const velocityInTabs = width > 0 ? event.velocityX / width : 0;
      const target = clampIndex(Math.round(pos.get() + velocityInTabs * 0.18));
      pos.set(withSpring(target, { ...SPRING, velocity: velocityInTabs }, finished => {
        if (finished) {
          velocity.set(0);
          runOnJS(onMotionEnd)();
          runOnJS(onTabSettled)(target);
        }
      }));
    });

  useAnimatedReaction(
    () => Math.round(clampIndex(pos.get())),
    (index, previousIndex) => {
      if (index !== previousIndex) runOnJS(setCurrent)(index);
    },
  );

  const lensStyle = useAnimatedStyle(() => {
    const stretch = Math.min(0.22, Math.abs(velocity.get()) * 0.05);
    return {
      width: itemW.get(),
      transform: [
        { translateX: pos.get() * itemW.get() },
        { scaleX: press.get() * (1 + stretch) },
        { scaleY: press.get() * (1 - stretch * 0.55) },
      ],
    };
  });

  const onLayout = (event: LayoutChangeEvent) => {
    itemW.set((event.nativeEvent.layout.width - PAD * 2) / N);
  };

  return (
    <GestureDetector gesture={barPan}>
    <View style={[styles.bar, { bottom: insets.bottom + 7 }]} onLayout={onLayout}>
      <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={styles.barTint} />
      <Animated.View pointerEvents="none" style={[styles.lens, lensStyle]}>
        <View style={styles.lensShine} />
      </Animated.View>
      {TABS.map((tab, index) => {
        const selected = index === current;
        return (
          <Pressable
            key={tab.path}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={styles.tab}
            onPressIn={() => { press.set(withSpring(1.1, { damping: 14, stiffness: 300 })); }}
            onPressOut={() => { press.set(withSpring(1, { damping: 12, stiffness: 260 })); }}
            onPress={() => onSelectTab(tab.path)}
          >
            <MaterialCommunityIcons name={tab.icon} size={24} color={selected ? C.lime : C.muted} />
            <Text style={[styles.tabLabel, selected && styles.tabLabelActive]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, overflow: 'hidden' },
  pages: { flex: 1, backgroundColor: C.bg, overflow: 'hidden' },
  page: { ...StyleSheet.absoluteFill, backgroundColor: C.bg, shadowColor: '#000', shadowOffset: { width: -14, height: 0 }, shadowRadius: 18 },
  dim: { backgroundColor: '#000' },
  bar: { position: 'absolute', left: 12, right: 12, height: 64, borderRadius: 32, overflow: 'hidden', borderWidth: 1, borderColor: '#292929', flexDirection: 'row', alignItems: 'center', padding: PAD, zIndex: 100 },
  barTint: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(17,17,17,0.6)' },
  lens: { position: 'absolute', top: PAD, left: PAD, height: 54, borderRadius: 27, backgroundColor: 'rgba(48,52,49,0.88)', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 4 },
  lensShine: { position: 'absolute', top: 1, left: 14, right: 14, height: 1, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.14)' },
  tab: { flex: 1, height: 54, alignItems: 'center', justifyContent: 'center', gap: 2 },
  tabLabel: { fontSize: 11, color: '#858C86', fontWeight: '600' },
  tabLabelActive: { color: C.text, fontWeight: '700' },
});
