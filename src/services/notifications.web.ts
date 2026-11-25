export function configureNotifications() {}

export async function showBudgetNotification(_title: string, _body: string) {
  // The in-app capsule and notification inbox handle web notifications.
  return true;
}
