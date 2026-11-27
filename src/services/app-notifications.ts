import {
  AppNotification,
  countUnreadAppNotifications,
  insertAppNotification,
  listAppNotifications,
  markAppNotificationsRead,
} from '@/database';

type Listener = (notification?: AppNotification) => void;
const listeners = new Set<Listener>();
let unreadCountRequest: Promise<number> | undefined;
let notificationRevision = 0;

function publish(notification?: AppNotification) {
  notificationRevision += 1;
  unreadCountRequest = undefined;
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

export function getUnreadAppNotificationCount(): Promise<number> {
  if (!unreadCountRequest) {
    const requestRevision = notificationRevision;
    let request: Promise<number>;
    request = countUnreadAppNotifications().then(count => (
      requestRevision === notificationRevision ? count : getUnreadAppNotificationCount()
    )).finally(() => {
      if (unreadCountRequest === request) unreadCountRequest = undefined;
    });
    unreadCountRequest = request;
  }
  return unreadCountRequest;
}

export async function markAppNotificationsAsRead() {
  await markAppNotificationsRead();
  publish();
}
