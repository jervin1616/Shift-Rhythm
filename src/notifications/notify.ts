import * as Notifications from 'expo-notifications';

import type { ReminderItem } from '../engine';

/** iOS keeps about 64 pending local notifications; stay under it. */
const MAX_PENDING = 60;

export const notificationsSupported = true;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Ask for permission. Call only when the user turns reminders on. */
export async function requestReminderPermission(): Promise<boolean> {
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  const res = await Notifications.requestPermissionsAsync();
  return res.granted;
}

export async function hasReminderPermission(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

/** Replace everything pending with the given reminders (soonest first, capped). */
export async function syncReminders(items: ReminderItem[]): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const r of items.slice(0, MAX_PENDING)) {
    await Notifications.scheduleNotificationAsync({
      content: { title: r.title, body: r.body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at },
    });
  }
}

export async function clearReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
