import type { ReminderItem } from '../engine';

// Web is a test harness only: notifications are tested on the phone.
export const notificationsSupported = false;
export async function requestReminderPermission(): Promise<boolean> {
  return false;
}
export async function hasReminderPermission(): Promise<boolean> {
  return false;
}
export async function syncReminders(items: ReminderItem[]): Promise<void> {
  void items;
}
export async function clearReminders(): Promise<void> {}
