import { buildTimeline, groupByDay, nextSleep, shiftOn } from '..';
import type { ShiftPattern } from '..';
import { FOUR_ON_THREE_OFF, NIGHTS_MON_FRI, TEST_PREFS, fmt, of, sleepStarts } from '../test-helpers';

test('tests run in the fixed America/New_York zone', () => {
  expect(process.env.TZ).toBe('America/New_York');
  expect(new Date(2026, 0, 5, 12).getTimezoneOffset()).toBe(300);
});

describe('fixed nights (23:00-07:00, Mon-Fri starts)', () => {
  // Week of Mon 2026-01-05. Defaults: 15 min commute, 30 min settle, 8h sleep.
  const events = buildTimeline({ pattern: NIGHTS_MON_FRI, prefs: TEST_PREFS }, '2026-01-05', 7);

  it('has 5 shifts that each end the next morning', () => {
    const shifts = of(events, 'shift');
    expect(shifts.map((s) => fmt(s.start))).toEqual([
      '2026-01-05 23:00', '2026-01-06 23:00', '2026-01-07 23:00',
      '2026-01-08 23:00', '2026-01-09 23:00',
    ]);
    expect(fmt(shifts[0].end!)).toBe('2026-01-06 07:00');
  });

  it('places sleep after the shift: end + 15 commute + 30 settle', () => {
    // Tue after Monday's shift. (Mon 03:45 is the weekend flip carrying over.)
    const tue = of(groupByDay(events).get('2026-01-06')!, 'sleep')[0];
    expect(fmt(tue.start)).toBe('2026-01-06 07:45');
    expect(fmt(tue.end!)).toBe('2026-01-06 15:45');
    expect(tue.sleepType).toBe('anchor');
  });

  it('puts last caffeine 6h before sleep and wind-down 30 min before', () => {
    const day = groupByDay(events).get('2026-01-06')!;
    expect(fmt(of(day, 'caffeine_cutoff')[0].start)).toBe('2026-01-06 01:45');
    expect(fmt(of(day, 'wind_down')[0].start)).toBe('2026-01-06 07:15');
  });

  it('puts the main meal 60 min after waking and the snack 4h later', () => {
    const day = groupByDay(events).get('2026-01-06')!;
    expect(fmt(of(day, 'main_meal')[0].start)).toBe('2026-01-06 16:45');
    expect(fmt(of(day, 'snack')[0].start)).toBe('2026-01-06 20:45');
  });

  it('honors adjustable defaults (10h sleep, 4h caffeine cutoff)', () => {
    const custom = buildTimeline(
      { pattern: NIGHTS_MON_FRI, prefs: { ...TEST_PREFS, sleepLengthMin: 600, caffeineCutoffBeforeSleepMin: 240 } },
      '2026-01-05', 7,
    );
    const day = groupByDay(custom).get('2026-01-06')!;
    expect(fmt(of(day, 'sleep')[0].end!)).toBe('2026-01-06 17:45');
    expect(fmt(of(day, 'caffeine_cutoff')[0].start)).toBe('2026-01-06 03:45');
  });
});

describe('shifts crossing midnight', () => {
  it('ends on the next calendar day when end <= start', () => {
    const s = shiftOn({ kind: 'fixed', days: [5], times: { start: '22:00', end: '06:00' } }, '2026-01-09')!;
    expect(fmt(s.start)).toBe('2026-01-09 22:00');
    expect(fmt(s.end)).toBe('2026-01-10 06:00');
  });
  it('keeps same-day shifts on one date', () => {
    const s = shiftOn({ kind: 'fixed', days: [1], times: { start: '07:00', end: '15:00' } }, '2026-01-05')!;
    expect(fmt(s.end)).toBe('2026-01-05 15:00');
  });
  it('supports custom per-day times', () => {
    const pattern: ShiftPattern = {
      kind: 'custom',
      perDay: { 1: { start: '23:00', end: '07:00' }, 3: { start: '19:00', end: '03:00' } },
    };
    expect(shiftOn(pattern, '2026-01-05')).not.toBeNull(); // Monday
    expect(shiftOn(pattern, '2026-01-06')).toBeNull(); // Tuesday off
    expect(fmt(shiftOn(pattern, '2026-01-07')!.end)).toBe('2026-01-08 03:00'); // Wednesday
  });
});

describe('4 on 3 off cycle (start date Mon 2026-01-05)', () => {
  it('works 4 days then rests 3, repeating', () => {
    const shifts = of(buildTimeline({ pattern: FOUR_ON_THREE_OFF, prefs: TEST_PREFS }, '2026-01-05', 14), 'shift');
    expect(shifts.map((s) => s.start.getDate())).toEqual([5, 6, 7, 8, 12, 13, 14, 15]);
  });
  it('projects the same cycle before the start date', () => {
    expect(shiftOn(FOUR_ON_THREE_OFF, '2025-12-29')).not.toBeNull(); // 7 days earlier
    expect(shiftOn(FOUR_ON_THREE_OFF, '2026-01-02')).toBeNull(); // 3 days before = off
  });
});

describe('day-off flip', () => {
  const pattern = FOUR_ON_THREE_OFF;
  it('steps sleep start earlier by 2h per day toward 23:00 (default)', () => {
    const starts = sleepStarts(buildTimeline({ pattern, prefs: TEST_PREFS }, '2026-01-09', 4));
    expect(starts).toEqual([
      '2026-01-09 07:45', // after last night shift
      '2026-01-10 05:45',
      '2026-01-11 03:45',
      '2026-01-12 01:45',
    ]);
  });
  it('marks those later blocks as flip steps', () => {
    const sleeps = of(buildTimeline({ pattern, prefs: TEST_PREFS }, '2026-01-09', 4), 'sleep');
    expect(sleeps.map((s) => s.sleepType)).toEqual(['anchor', 'flip', 'flip', 'flip']);
  });
  it('honors an adjustable flip speed (3h per day, stops at target)', () => {
    const starts = sleepStarts(
      buildTimeline({ pattern, prefs: { ...TEST_PREFS, flipMinutesPerDay: 180 } }, '2026-01-09', 4),
    );
    expect(starts).toEqual([
      '2026-01-09 07:45', '2026-01-10 04:45', '2026-01-11 01:45', '2026-01-11 23:00',
    ]);
  });
  it('does not flip between back-to-back nights', () => {
    // Tue..Fri sleeps all follow a shift the night before.
    const sleeps = of(buildTimeline({ pattern: NIGHTS_MON_FRI, prefs: TEST_PREFS }, '2026-01-06', 4), 'sleep');
    expect(sleeps.map((s) => fmt(s.start))).toEqual([
      '2026-01-06 07:45', '2026-01-07 07:45', '2026-01-08 07:45', '2026-01-09 07:45',
    ]);
    expect(sleeps.every((s) => s.sleepType === 'anchor')).toBe(true);
  });
  it('flips over a Mon-Fri weekend: Sat anchor, then 2h earlier each day', () => {
    const starts = sleepStarts(buildTimeline({ pattern: NIGHTS_MON_FRI, prefs: TEST_PREFS }, '2026-01-10', 3));
    expect(starts).toEqual(['2026-01-10 07:45', '2026-01-11 05:45', '2026-01-12 03:45']);
  });
  it('moves toward 23:00 later when that is the shorter way', () => {
    // Day shift 07:00-15:00, sleep ends 05:45, starts 21:45. Target 23:00 is 75 min later.
    const dayPattern: ShiftPattern = { kind: 'fixed', days: [1, 2, 3, 4, 5], times: { start: '07:00', end: '15:00' } };
    const starts = sleepStarts(buildTimeline({ pattern: dayPattern, prefs: TEST_PREFS }, '2026-01-09', 3));
    expect(starts).toContain('2026-01-09 23:00'); // Friday night: weekend flip step (+75 min)
    expect(starts).toContain('2026-01-10 23:00'); // Saturday night
  });
});

describe('meal cutoff and next sleep countdown', () => {
  it('skips meals that land inside the pre-sleep cutoff window', () => {
    const events = buildTimeline(
      { pattern: NIGHTS_MON_FRI, prefs: { ...TEST_PREFS, mealCutoffBeforeSleepMin: 900 } },
      '2026-01-06', 1,
    );
    // Next sleep starts 07:45 next day; 15h cutoff means last meal by 16:45.
    expect(of(events, 'main_meal')).toHaveLength(1);
    expect(of(events, 'snack')).toHaveLength(0);
  });
  it('finds the next sleep block and counts down to it', () => {
    const events = buildTimeline({ pattern: NIGHTS_MON_FRI, prefs: TEST_PREFS }, '2026-01-05', 3);
    const now = new Date(2026, 0, 6, 5, 45); // Tue 05:45, mid-shift
    const n = nextSleep(events, now)!;
    expect(n.inProgress).toBe(false);
    expect(n.msUntilStart).toBe(2 * 3600000); // 07:45
  });
  it('reports when you are already in a sleep block', () => {
    const events = buildTimeline({ pattern: NIGHTS_MON_FRI, prefs: TEST_PREFS }, '2026-01-05', 3);
    const n = nextSleep(events, new Date(2026, 0, 6, 10, 0))!;
    expect(n.inProgress).toBe(true);
  });
});

describe('copy rules', () => {
  it('never uses the banned health words in labels', () => {
    const events = buildTimeline({ pattern: NIGHTS_MON_FRI, prefs: TEST_PREFS }, '2026-01-05', 7);
    const text = events.map((e) => e.label).join(' ');
    expect(text).not.toMatch(/\b(treat\w*|cure\w*|fix\w*|diagnos\w*|heal\w*)\b/i);
  });
});
