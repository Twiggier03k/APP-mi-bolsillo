import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '@/constants/theme';
import { AppNotification } from '@/database';
import { subscribeToAppNotifications } from '@/services/app-notifications';

export default function NotificationToast() {
  const [notification, setNotification] = useState<AppNotification | null>(null);
  const progress = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  useEffect(() => subscribeToAppNotifications(next => {
    if (!next) return;
    setNotification(next);
    progress.value = 0;
    progress.value = withSpring(1, { damping: 18, stiffness: 190 });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      progress.value = withTiming(0, { duration: 220 });
      setTimeout(() => setNotification(current => current?.id === next.id ? null : current), 260);
    }, 5000);
  }), [progress]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const capsuleStyle = useAnimatedStyle(() => ({
    width: interpolate(progress.value, [0, 0.32, 1], [46, 58, Math.min(width - 32, 420)]),
    opacity: interpolate(progress.value, [0, 0.35, 1], [0, 0.8, 1]),
    transform: [{ translateY: interpolate(progress.value, [0, 1], [-28, 0]) }],
  }));
  const contentStyle = useAnimatedStyle(() => ({ opacity: interpolate(progress.value, [0.4, 0.8, 1], [0, 0.75, 1]) }));

  if (!notification) return null;
  return <View pointerEvents="box-none" style={[styles.host, { top: insets.top + 8 }]}>
    <Pressable accessibilityRole="button" accessibilityLabel={`Notificación: ${notification.title}. Abrir bandeja de notificaciones`} onPress={() => { if (timer.current) clearTimeout(timer.current); setNotification(null); router.push('/notifications'); }}>
      <Animated.View style={[styles.capsule, capsuleStyle]}>
        <View style={styles.icon}><MaterialCommunityIcons name="bell-ring" size={18} color={C.lime} /></View>
        <Animated.View style={[styles.copy, contentStyle]}>
          <Text numberOfLines={1} style={styles.title}>{notification.title}</Text>
          <Text numberOfLines={2} style={styles.body}>{notification.body}</Text>
        </Animated.View>
      </Animated.View>
    </Pressable>
  </View>;
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 1000 },
  capsule: { height: 62, flexDirection: 'row', alignItems: 'center', gap: 10, overflow: 'hidden', paddingHorizontal: 10, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(198,255,112,0.45)', backgroundColor: '#202020', shadowColor: '#000', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.35, shadowRadius: 12, elevation: 9 },
  icon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(198,255,112,0.12)' },
  copy: { flex: 1, minWidth: 0, paddingRight: 5 },
  title: { color: C.text, fontSize: 13, fontWeight: '700' },
  body: { color: C.muted, fontSize: 11, lineHeight: 14, marginTop: 2 },
});
