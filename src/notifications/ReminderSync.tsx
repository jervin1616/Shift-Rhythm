import { useEffect, useMemo } from 'react';

import { buildReminders } from '../engine';
import { useApp } from '../state/AppProvider';
import { clearReminders, hasReminderPermission, syncReminders } from './notify';

/** Keeps scheduled reminders in step with the plan. Renders nothing. */
export function ReminderSync() {
  const { appState } = useApp();
  const pattern = appState?.pattern;
  const prefs = appState?.prefs;
  const reminders = appState?.reminders;

  const items = useMemo(() => {
    if (!pattern || !reminders) return [];
    return buildReminders({ pattern, prefs }, new Date(), reminders);
  }, [pattern, prefs, reminders]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (!reminders?.enabled || !(await hasReminderPermission())) {
          if (alive) await clearReminders();
          return;
        }
        if (alive) await syncReminders(items);
      } catch {
        // Scheduling is best effort; the plan itself does not depend on it.
      }
    })();
    return () => {
      alive = false;
    };
  }, [items, reminders?.enabled]);

  return null;
}
