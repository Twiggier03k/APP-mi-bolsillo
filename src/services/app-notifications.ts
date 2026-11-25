import {
  AppNotification,
  countUnreadAppNotifications,
  insertAppNotification,
  listAppNotifications,
  markAppNotificationsRead,
} from '@/database';

type Listener = (notification?: AppNotification) => void;
const listeners = new Set<Listener>();

function publish(notification?: AppNotification) {
  listeners.forEach(listener => listener(notification));
}

export function subscribeToAppNotifications(listener: Listener) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export async function createAppNotification(title: string, body: string) {
  const notification = await insertAppNotification(title, body);
  publish(notification);
  return notification;
}

export async function getAppNotifications() {
  return listAppNotifications();
}

export async function getUnreadAppNotificationCount() {
  return countUnreadAppNotifications();
}

export async function markAppNotificationsAsRead() {
  await markAppNotificationsRead();
  publish();
}
