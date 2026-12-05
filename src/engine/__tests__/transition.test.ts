import { buildTimeline, getNowNext } from '..';
import { FOUR_ON_THREE_OFF, NIGHTS_MON_FRI, fmt, of, sleepStarts } from '../test-helpers';

// Owner settings: commute 15, settle 150, sleep 8 h, Mon-Fri 11 PM to 7 AM.
const PREFS = { commuteMin: 15, settleMin: 150, sleepLengthMin: 480, napOn: true };
const input = { pattern: NIGHTS_MON_FRI, prefs: PREFS };

describe('stay-nocturnal days off (default)', () => {
  const events = buildTimeline(input, '2026-01-09', 5); // Fri .. Tue
  const sleeps = of(events, 'sleep');

  test('work week -> off nights -> back, owner weekend', () => {
    expect(sleepStarts(events)).toEqual([
      '2026-01-09 09:45', // after Thu's shift
      '2026-01-10 09:45', // after Fri's shift (anchor)
      '2026-01-11 04:00', // Sat night awake, then Sun 4 AM
      '2026-01-12 05:00', // Sun night awake, last off night starts later
      '2026-01-12 19:40', // pre-shift nap
      '2026-01-13 09:45',
    ]);
  });

  test('wake times are a late afternoon, midday and afternoon', () => {
    expect(sleeps.map((s) => fmt(s.end as Date))).toContain('2026-01-11 12:00');
    expect(sleeps.map((s) => fmt(s.end as Date))).toContain('2026-01-12 13:00');
  });

  test('nap is 90 minutes and ends 90 minutes before leaving', () => {
    const nap = sleeps.find((s) => s.sleepType === 'nap');
    expect(nap).toBeDefined();
    expect(((nap!.end as Date).getTime() - nap!.start.getTime()) / 60000).toBe(90);
    const leave = of(events, 'leave').find((e) => fmt(e.start) === '2026-01-12 22:40');
    expect((leave!.start.getTime() - (nap!.end as Date).getTime()) / 60000).toBe(90);
  });

  test('no sleep block overlaps another or the shift', () => {
    const ranges = [...sleeps, ...of(events, 'shift')].sort((a, b) => a.start.getTime() - b.start.getTime());
    for (let i = 1; i < ranges.length; i++) {
      expect((ranges[i - 1].end as Date).getTime()).toBeLessThanOrEqual(ranges[i].start.getTime());
    }
  });

  test('no nap and no off-night blocks between back-to-back shifts', () => {
    const tue = buildTimeline(input, '2026-01-13', 3);
    expect(of(tue, 'sleep').every((s) => s.sleepType === 'anchor')).toBe(true);
  });

  test('settings: nap off, custom off-night start', () => {
    const e = buildTimeline(
      { pattern: NIGHTS_MON_FRI, prefs: { ...PREFS, napOn: false, offNightSleepStart: '03:00', lastOffNightSleepStart: '03:00' } },
      '2026-01-09',
      5,
    );
    expect(of(e, 'sleep').some((s) => s.sleepType === 'nap')).toBe(false);
    expect(sleepStarts(e)).toContain('2026-01-11 03:00');
  });

  test('4 on 3 off: three off nights then the nap', () => {
    const e = buildTimeline({ pattern: FOUR_ON_THREE_OFF, prefs: PREFS }, '2026-01-05', 10);
    const starts = sleepStarts(e);
    // Shifts Mon-Thu. Off Fri, Sat, Sun nights; back Mon.
    expect(starts).toContain('2026-01-10 04:00');
    expect(starts).toContain('2026-01-11 04:00');
    expect(starts).toContain('2026-01-12 05:00');
    expect(of(e, 'sleep').filter((s) => s.sleepType === 'nap' && s.start.getDate() === 12)).toHaveLength(1);
  });

  test('pre-shift meal stays before the nap and is not skipped', () => {
    const meals = of(events, 'pre_shift_meal').map((m) => fmt(m.start));
    expect(meals).toContain('2026-01-12 19:10');
  });
});

describe('now/next with a nap', () => {
  test('before the nap the next action is the nap', () => {
    const nn = getNowNext(input, new Date(2026, 0, 12, 19, 20));
    expect(nn.next?.label).toBe('Start pre-shift nap');
  });
  test('during the nap the phase is sleeping', () => {
    expect(getNowNext(input, new Date(2026, 0, 12, 20, 0)).phase).toBe('sleeping');
  });
});

describe('nap is opt-in', () => {
  test('off by default: no nap block', () => {
    const e = buildTimeline({ pattern: NIGHTS_MON_FRI, prefs: { commuteMin: 15, settleMin: 150 } }, '2026-01-09', 5);
    expect(of(e, 'sleep').some((s) => s.sleepType === 'nap')).toBe(false);
  });
});
