import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

let androidChannelReady = false;

export function configureNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function showBudgetNotification(title: string, body: string) {
  try {
    if (Platform.OS === 'android' && !androidChannelReady) {
      await Notifications.setNotificationChannelAsync('budget-alerts', {
        name: 'Alertas de presupuesto',
        importance: AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 150, 250],
      });
      androidChannelReady = true;
    }

    let permission = await Notifications.getPermissionsAsync();
    if (!permission.granted && permission.canAskAgain) {
      permission = await Notifications.requestPermissionsAsync();
    }
    if (!permission.granted) return false;

    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: null,
    });
    return true;
  } catch {
    return false;
  }
}
