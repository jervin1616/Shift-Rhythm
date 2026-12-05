import {
  buildReminders, buildTimeline, DEFAULT_REMINDER_SETTINGS, makeCheckIn, pendingCheckIn, resolveSuggestion,
  resolvePrefs, starterTasks, suggestAll, suggestChange, suggestSlot, weeklySummary, candidateSlots,
} from '..';
import type { CheckIn, Suggestion } from '..';
import { NIGHTS_MON_FRI, fmt, of } from '../test-helpers';

const input = { pattern: NIGHTS_MON_FRI, prefs: { commuteMin: 15, settleMin: 150, sleepLengthMin: 480 } };
const prefs = resolvePrefs(input.prefs);

function ci(date: string, wakeLateMin: number, quality: number, followed: CheckIn['followed'] = 'yes'): CheckIn {
  const [y, m, d] = date.split('-').map(Number);
  const planned = new Date(y, m - 1, d, 17, 45);
  const sleep = new Date(y, m - 1, d, 9, 45);
  return {
    date,
    at: new Date(y, m - 1, d, 18, 0).toISOString(),
    plannedSleepStart: sleep.toISOString(),
    plannedWake: planned.toISOString(),
    actualWake: new Date(planned.getTime() + wakeLateMin * 60000).toISOString(),
    quality,
    energy: 3,
    followed,
  };
}

describe('check-in', () => {
  test('offered after waking, not again once saved', () => {
    const now = new Date(2026, 0, 6, 18, 30); // Tue 6:30 PM, slept 9:45-5:45
    const p = pendingCheckIn(input, now, []);
    expect(p).not.toBeNull();
    expect(p!.date).toBe('2026-01-06');
    const saved = makeCheckIn(p!, now, new Date(2026, 0, 6, 17, 45), 4, 4, 'yes');
    expect(pendingCheckIn(input, now, [saved])).toBeNull();
  });
  test('not offered while asleep or long after waking', () => {
    expect(pendingCheckIn(input, new Date(2026, 0, 6, 12, 0), [])).toBeNull();
    expect(pendingCheckIn(input, new Date(2026, 0, 6, 23, 55), [])?.date).toBe('2026-01-06');
  });
});

describe('adaptation', () => {
  const now = new Date(2026, 0, 10, 12, 0);
  test('nothing before 3 check-ins', () => {
    expect(suggestChange([ci('2026-01-06', 60, 3), ci('2026-01-07', 60, 3)], [], prefs, now)).toBeNull();
  });
  test('wakes later than planned -> ONE sleep-length suggestion, not applied', () => {
    const s = suggestChange([ci('2026-01-06', 45, 4), ci('2026-01-07', 45, 4), ci('2026-01-08', 45, 4)], [], prefs, now);
    expect(s?.type).toBe('sleep_longer');
    expect(s?.change).toEqual({ sleepLengthMin: 525 });
    expect(prefs.sleepLengthMin).toBe(480);
  });
  test('wakes earlier -> shorter', () => {
    const s = suggestChange([ci('2026-01-06', -60, 4), ci('2026-01-07', -60, 4), ci('2026-01-08', -60, 4)], [], prefs, now);
    expect(s?.type).toBe('sleep_shorter');
    expect(s?.change).toEqual({ sleepLengthMin: 420 });
  });
  test('low quality wins and suggests an earlier cutoff', () => {
    const s = suggestChange([ci('2026-01-06', 45, 2), ci('2026-01-07', 45, 2), ci('2026-01-08', 45, 2)], [], prefs, now);
    expect(s?.type).toBe('earlier_cutoff');
    expect(s?.change).toEqual({ caffeineCutoffBeforeSleepMin: 420 });
  });
  test('on-plan data gives no suggestion', () => {
    expect(suggestChange([ci('2026-01-06', 5, 4), ci('2026-01-07', -5, 4), ci('2026-01-08', 0, 5)], [], prefs, now)).toBeNull();
  });
  test('open suggestion is kept; dismissed one needs 3 NEW check-ins', () => {
    const rows = [ci('2026-01-06', 45, 4), ci('2026-01-07', 45, 4), ci('2026-01-08', 45, 4)];
    const s = suggestChange(rows, [], prefs, now) as Suggestion;
    expect(suggestChange(rows, [s], prefs, now)?.id).toBe(s.id);
    const dismissed = resolveSuggestion([s], s.id, 'dismissed', new Date(2026, 0, 9, 12, 0));
    expect(dismissed[0].status).toBe('dismissed');
    expect(suggestChange(rows, dismissed, prefs, now)).toBeNull();
    const more = [...rows, ci('2026-01-10', 45, 4), ci('2026-01-11', 45, 4), ci('2026-01-12', 45, 4)];
    expect(suggestChange(more, dismissed, prefs, new Date(2026, 0, 13))?.type).toBe('sleep_longer');
  });
  test('copy has no banned words', () => {
    const s = suggestChange([ci('2026-01-06', 45, 2), ci('2026-01-07', 45, 2), ci('2026-01-08', 45, 2)], [], prefs, now);
    expect(s!.text).not.toMatch(/\b(treat|cure|fix|diagnose|heal)/i);
  });
});

describe('weekly summary', () => {
  test('null with no data', () => {
    expect(weeklySummary([], '2026-01-12')).toBeNull();
  });
  test('averages and plain suggestion', () => {
    const rows = [ci('2026-01-06', 0, 4, 'yes'), ci('2026-01-07', 30, 3, 'partly'), ci('2026-01-08', 60, 5, 'no')];
    const s = weeklySummary(rows, '2026-01-12')!;
    expect(s.count).toBe(3);
    expect(s.followedPct).toBe(50);
    expect(s.wakeSpreadMin).toBe(60);
    expect(s.avgQuality).toBe(4);
    expect(s.avgSleepHours).toBeGreaterThan(8);
    expect(s.suggestion).toMatch(/habit/);
  });
  test('ignores check-ins older than 7 days', () => {
    expect(weeklySummary([ci('2026-01-01', 0, 4)], '2026-01-12')).toBeNull();
  });
  test('few check-ins asks for more', () => {
    expect(weeklySummary([ci('2026-01-08', 0, 4)], '2026-01-12')!.suggestion).toMatch(/more check-ins/);
  });
});

describe('reminders', () => {
  const on = { ...DEFAULT_REMINDER_SETTINGS, enabled: true };
  const now = new Date(2026, 0, 5, 12, 0); // Mon noon
  const items = buildReminders(input, now, on, 7);

  test('disabled gives nothing', () => {
    expect(buildReminders(input, now, DEFAULT_REMINDER_SETTINGS)).toEqual([]);
  });
  test('only future, sorted, at most 6 per day', () => {
    expect(items.every((r) => r.at > now)).toBe(true);
    const per = new Map<string, number>();
    items.forEach((r) => per.set(fmt(r.at).slice(0, 10), (per.get(fmt(r.at).slice(0, 10)) ?? 0) + 1));
    expect(Math.max(...per.values())).toBeLessThanOrEqual(6);
    expect(items.map((r) => r.at.getTime())).toEqual([...items.map((r) => r.at.getTime())].sort((a, b) => a - b));
  });
  test('quiet hours: nothing fires while asleep', () => {
    const sleeps = of(buildTimelineFor(), 'sleep');
    for (const r of items) {
      for (const s of sleeps) {
        const inside = r.at > s.start && r.at < (s.end as Date);
        expect(inside).toBe(false);
      }
    }
  });
  test('per-type toggle', () => {
    const noCut = buildReminders(input, now, { ...on, types: { ...on.types, caffeine_cutoff: false } }, 7);
    expect(noCut.some((r) => r.type === 'caffeine_cutoff')).toBe(false);
    expect(items.some((r) => r.type === 'caffeine_cutoff')).toBe(true);
  });
  test('priority: sleep start and leave survive a crowded day', () => {
    const all = { ...on, types: { ...on.types, sunglasses: true, hydration: true, shift_meal: true } };
    const crowded = buildReminders({ pattern: NIGHTS_MON_FRI, prefs: { ...input.prefs, shiftMealOn: true } }, now, all, 3);
    const tue = crowded.filter((r) => fmt(r.at).startsWith('2026-01-06'));
    expect(tue.some((r) => r.type === 'leave')).toBe(true);
    expect(tue.some((r) => r.type === 'sleep_start')).toBe(true);
  });
  test('sunglasses when the drive home is in daylight', () => {
    const s = buildReminders(input, now, { ...on, types: { ...on.types, sunglasses: true } }, 3).filter((r) => r.type === 'sunglasses');
    expect(s.length).toBeGreaterThan(0);
    expect(fmt(s[0].at).slice(11)).toBe('06:55');
  });
  test('copy has no banned words', () => {
    for (const r of items) expect(`${r.title} ${r.body}`).not.toMatch(/\b(treat|cure|fix|diagnose|heal)/i);
  });
});

const buildTimelineFor = () => buildTimeline(input, '2026-01-04', 9);

describe('weekend tasks', () => {
  const now = new Date(2026, 0, 10, 12, 0); // Sat noon: owner asleep until 5:45 PM
  const task = (over = {}) => ({ ...starterTasks()[1], ...over });

  test('first suggestion is after wake, on an off day, not in sleep', () => {
    const t = task();
    const s = suggestSlot(input, t, [], now)!;
    expect(fmt(s)).toBe('2026-01-10 18:15'); // wake 5:45 PM + 30 min
  });
  test('never on a day with a shift start (Mon)', () => {
    const slots = candidateSlots(input, task(), [], now);
    expect(slots.every((d) => d.getDay() === 6 || d.getDay() === 0)).toBe(true);
  });
  test('does not stack on an accepted task and keeps a gap', () => {
    const a = task({ id: 'a', scheduledAt: new Date(2026, 0, 10, 18, 15).toISOString(), durationMin: 60 });
    const b = task({ id: 'b' });
    const s = suggestSlot(input, b, [a], now)!;
    expect(s.getTime()).toBeGreaterThanOrEqual(new Date(2026, 0, 10, 19, 30).getTime());
  });
  test('moving past a suggestion gives the next one', () => {
    const t = task();
    const first = suggestSlot(input, t, [], now)!;
    const second = suggestSlot(input, { ...t, skipCount: 1 }, [], now)!;
    expect(second.getTime()).toBeGreaterThan(first.getTime());
  });
  test('five starter tasks', () => {
    expect(starterTasks()).toHaveLength(5);
  });
});

describe('reminders on days off', () => {
  const on = { ...DEFAULT_REMINDER_SETTINGS, enabled: true };
  const items = buildReminders(input, new Date(2026, 0, 10, 12, 0), on, 3); // Sat noon, 3 days
  const at = (type: string) => items.filter((r) => r.type === type).map((r) => fmt(r.at));
  test('sleep start, wind-down and caffeine cutoff fire for the off-night sleeps', () => {
    expect(at('sleep_start')).toEqual(expect.arrayContaining(['2026-01-11 04:00', '2026-01-12 05:00']));
    expect(at('wind_down')).toEqual(expect.arrayContaining(['2026-01-11 03:15', '2026-01-12 04:15']));
    expect(at('caffeine_cutoff')).toEqual(expect.arrayContaining(['2026-01-10 22:00', '2026-01-11 23:00']));
  });
  test('nothing fires during the off-day sleeps', () => {
    for (const r of items) {
      const t = fmt(r.at);
      expect(t > '2026-01-11 04:00' && t < '2026-01-11 12:00').toBe(false);
    }
  });
});

describe('fall-asleep time in check-ins', () => {
  test('measured sleep uses the fall-asleep time when saved', () => {
    const base = ci('2026-01-08', 0, 4); // planned 9:45 AM to 5:45 PM = 8 h
    const late = { ...base, actualSleepStart: new Date(2026, 0, 8, 12, 15).toISOString() }; // 5.5 h
    expect(weeklySummary([base], '2026-01-12')!.avgSleepHours).toBe(8);
    expect(weeklySummary([base], '2026-01-12')!.sleepEstimated).toBe(true);
    const s = weeklySummary([late], '2026-01-12')!;
    expect(s.avgSleepHours).toBe(5.5);
    expect(s.sleepEstimated).toBe(false);
  });
  test('makeCheckIn stores it', () => {
    const now = new Date(2026, 0, 6, 18, 30);
    const p = pendingCheckIn(input, now, [])!;
    const row = makeCheckIn(p, now, p.plannedWake, 4, 4, 'yes', new Date(2026, 0, 6, 11, 0));
    expect(fmt(new Date(row.actualSleepStart as string))).toBe('2026-01-06 11:00');
  });
});

describe('suggestions across several tasks', () => {
  const now = new Date(2026, 0, 10, 12, 0);
  const sug = suggestAll(input, starterTasks(), now);
  const times = Object.values(sug).filter((d): d is Date => d !== null);

  test('every starter task gets a different time', () => {
    expect(times).toHaveLength(5);
    expect(new Set(times.map((d) => d.getTime())).size).toBe(5);
  });
  test('no overlaps, at most 2 per day, never on a shift-start day', () => {
    const tasks = starterTasks();
    const spans = tasks.map((t) => {
      const s = (sug[t.id] as Date).getTime();
      return [s, s + (t.durationMin ?? 60) * 60000] as const;
    }).sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < spans.length; i++) expect(spans[i - 1][1]).toBeLessThanOrEqual(spans[i][0]);
    const perDay = new Map<string, number>();
    times.forEach((d) => perDay.set(fmt(d).slice(0, 10), (perDay.get(fmt(d).slice(0, 10)) ?? 0) + 1));
    expect(Math.max(...perDay.values())).toBeLessThanOrEqual(2);
    expect(times.every((d) => d.getDay() === 6 || d.getDay() === 0)).toBe(true);
  });
  test('an accepted task is respected', () => {
    const tasks = starterTasks();
    tasks[0] = { ...tasks[0], scheduledAt: (sug[tasks[0].id] as Date).toISOString() };
    const again = suggestAll(input, tasks, now);
    expect(again[tasks[0].id]).toBeUndefined();
    expect(Object.values(again).every((d) => d && d.getTime() !== (sug[tasks[0].id] as Date).getTime())).toBe(true);
  });
});
