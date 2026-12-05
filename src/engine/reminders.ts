import { REMINDERS } from './config';
import { addDays, atMinutes, parseClock, toLocalDate } from './dates';
import type { ReminderItem, ReminderSettings, ReminderType } from './coachTypes';
import { buildTimeline, computePlan } from './plan';
import type { EventKind, PlanInput } from './types';

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: false,
  types: {
    sleep_start: true,
    leave: true,
    caffeine_cutoff: true,
    wind_down: true,
    pre_shift_meal: true,
    shift_meal: true,
    sunglasses: false,
    hydration: false,
  },
  sunrise: REMINDERS.defaultSunrise,
  sunset: REMINDERS.defaultSunset,
  promptDismissed: false,
};

export const REMINDER_LABEL: Record<ReminderType, string> = {
  sleep_start: 'Sleep start',
  leave: 'Leave for work',
  caffeine_cutoff: 'Caffeine cutoff',
  wind_down: 'Wind-down',
  pre_shift_meal: 'Pre-shift meal',
  shift_meal: 'Shift meal',
  sunglasses: 'Sunglasses for the drive home',
  hydration: 'Water break',
};

const COPY: Record<ReminderType, { title: string; body: string }> = {
  sleep_start: { title: 'Time to sleep', body: 'Suggested sleep start. Phone down, lights low.' },
  leave: { title: 'Time to leave for work', body: 'Suggested time to head out.' },
  caffeine_cutoff: { title: 'Caffeine cutoff', body: 'Last call for caffeine before your sleep.' },
  wind_down: { title: 'Start winding down', body: 'Dim the lights. Sleep is coming up.' },
  pre_shift_meal: { title: 'Pre-shift meal', body: 'A good time for a proper meal before work.' },
  shift_meal: { title: 'Shift meal', body: 'Suggested time to eat during your shift.' },
  sunglasses: { title: 'Sunglasses for the drive home', body: 'It will be bright out.' },
  hydration: { title: 'Water break', body: 'Have some water.' },
};

const KIND_TO_TYPE: Partial<Record<EventKind, ReminderType>> = {
  sleep: 'sleep_start',
  leave: 'leave',
  caffeine_cutoff: 'caffeine_cutoff',
  wind_down: 'wind_down',
  pre_shift_meal: 'pre_shift_meal',
  shift_meal: 'shift_meal',
};

/**
 * Reminders for the next days, from the plan. Quiet hours: nothing fires while a
 * sleep block is in progress (the sleep-start reminder itself fires at its start).
 * At most REMINDERS.maxPerDay per local day, highest priority kept.
 */
export function buildReminders(
  input: PlanInput,
  now: Date,
  settings: ReminderSettings,
  days: number = REMINDERS.horizonDays,
): ReminderItem[] {
  if (!settings.enabled) return [];
  const from = toLocalDate(now);
  const events = buildTimeline(input, from, days + 1);
  const { shifts, blocks } = computePlan(input, from, days + 1);
  const raw: ReminderItem[] = [];

  for (const e of events) {
    const type = KIND_TO_TYPE[e.kind];
    if (!type) continue;
    const copy = type === 'sleep_start' && e.sleepType === 'nap' ? { title: 'Time for your nap', body: 'Suggested pre-shift nap.' } : COPY[type];
    raw.push({ id: `${type}-${e.start.getTime()}`, type, at: e.start, ...copy });
  }
  const sunrise = parseClock(settings.sunrise);
  const sunset = parseClock(settings.sunset);
  for (const s of shifts) {
    const h = new Date(s.start.getTime() + REMINDERS.hydrationAfterShiftStartMin * 60000);
    raw.push({ id: `hydration-${h.getTime()}`, type: 'hydration', at: h, ...COPY.hydration });
    const end = new Date(s.end.getTime() - REMINDERS.sunglassesBeforeShiftEndMin * 60000);
    const endMin = s.end.getHours() * 60 + s.end.getMinutes();
    if (endMin >= sunrise - REMINDERS.sunglassesSunriseLeadMin && endMin < sunset) {
      raw.push({ id: `sunglasses-${end.getTime()}`, type: 'sunglasses', at: end, ...COPY.sunglasses });
    }
  }

  const horizonEnd = atMinutes(addDays(from, days), 0).getTime();
  const quiet = (at: Date, type: ReminderType) =>
    blocks.some((b) => at.getTime() > b.start.getTime() && at.getTime() < b.end.getTime() && !(type === 'sleep_start'));

  const kept = raw.filter(
    (r) => settings.types[r.type] && r.at.getTime() > now.getTime() && r.at.getTime() < horizonEnd && !quiet(r.at, r.type),
  );

  const rank = (t: ReminderType) => REMINDERS.priority.indexOf(t);
  const byDay = new Map<string, ReminderItem[]>();
  for (const r of kept) {
    const k = toLocalDate(r.at);
    byDay.set(k, [...(byDay.get(k) ?? []), r]);
  }
  const out: ReminderItem[] = [];
  byDay.forEach((list) => {
    list
      .sort((a, b) => rank(a.type) - rank(b.type) || a.at.getTime() - b.at.getTime())
      .slice(0, REMINDERS.maxPerDay)
      .forEach((r) => out.push(r));
  });
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}
