import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C } from '@/constants/theme';
import { AppNotification } from '@/database';
import { getAppNotifications, markAppNotificationsAsRead } from '@/services/app-notifications';

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const refresh = useCallback(async () => {
    try {
      await markAppNotificationsAsRead();
      setNotifications(await getAppNotifications());
    } catch { /* Keep the notification screen usable if storage is unavailable. */ }
  }, []);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  return <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
    <View style={styles.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Volver" onPress={() => router.back()} style={styles.back}><MaterialCommunityIcons name="arrow-left" size={20} color={C.text} /></Pressable>
      <Text style={styles.heading}>Notificaciones</Text>
      <View style={styles.back} />
    </View>
    <ScrollView contentContainerStyle={styles.content}>
      {notifications.length === 0
        ? <View style={styles.empty}><View style={styles.emptyIcon}><MaterialCommunityIcons name="bell-check-outline" size={25} color={C.lime} /></View><Text style={styles.emptyTitle}>Todo al día</Text><Text style={styles.muted}>Aquí aparecerán los avisos de tus presupuestos.</Text></View>
        : notifications.map(item => <View key={item.id} style={styles.item}>
          <View style={styles.icon}><MaterialCommunityIcons name="chart-donut" size={19} color={C.lime} /></View>
          <View style={styles.copy}><Text style={styles.title}>{item.title}</Text><Text style={styles.body}>{item.body}</Text><Text style={styles.date}>{new Date(item.created_at).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}</Text></View>
        </View>)}
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  back: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: C.surface },
  heading: { color: C.text, fontSize: 19, fontWeight: '700' },
  content: { padding: 16, gap: 10, flexGrow: 1 },
  empty: { flex: 1, minHeight: 300, alignItems: 'center', justifyContent: 'center', gap: 10 },
  emptyIcon: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface },
  emptyTitle: { color: C.text, fontSize: 16, fontWeight: '700' },
  muted: { color: C.muted, fontSize: 13, textAlign: 'center' },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface },
  icon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: C.raised },
  copy: { flex: 1, gap: 4 },
  title: { color: C.text, fontSize: 14, fontWeight: '700' },
  body: { color: C.muted, fontSize: 13, lineHeight: 18 },
  date: { color: C.muted, fontSize: 11, marginTop: 3 },
});
