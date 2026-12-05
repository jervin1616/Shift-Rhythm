import { buildTimeline, eventsOverlappingDay } from '..';
import type { PlanEvent, ShiftPattern } from '..';
import { fmt } from '../test-helpers';

const weekdays = [1, 2, 3, 4, 5] as (0 | 1 | 2 | 3 | 4 | 5 | 6)[];
const fixed = (start: string, end: string): ShiftPattern => ({ kind: 'fixed', days: weekdays, times: { start, end } });

/** Events as 'kind @ time' for one local date, easy to read in assertions. */
function day(pattern: ShiftPattern, date: string, prefs = {}): string[] {
  const events = buildTimeline({ pattern, prefs }, date, 1);
  return events.map((e: PlanEvent) => `${e.kind} @ ${fmt(e.start).slice(11)}`);
}
const at = (events: string[], kind: string) => events.find((e) => e.startsWith(kind + ' @'));

// Defaults: commute 15, settle 90, wind-down 45, sleep 8 h, leave buffer 5, wake buffer 60,
// caffeine 6 h before sleep, first meal wake+30, pre-shift meal leave-3.5 h, snack = arrival.

describe('standard 11 PM to 7 AM shift (Tuesday 2026-01-06)', () => {
  const ev = day(fixed('23:00', '07:00'), '2026-01-06');
  it('computes every time backward from the shift', () => {
    // arrival 07:15 -> sleep 08:45 -> wake 16:45; leave 22:40.
    expect(at(ev, 'post_shift_snack')).toBe('post_shift_snack @ 07:15'); // end + commute
    expect(at(ev, 'wind_down')).toBe('wind_down @ 08:00'); // sleep start - 45
    expect(at(ev, 'sleep')).toBe('sleep @ 08:45');
    expect(at(ev, 'caffeine_cutoff')).toBe('caffeine_cutoff @ 02:45'); // sleep start - 6 h
    expect(at(ev, 'wake')).toBe('wake @ 16:45'); // sleep start + 8 h
    expect(at(ev, 'first_meal')).toBe('first_meal @ 17:15'); // wake + 30
    expect(at(ev, 'pre_shift_meal')).toBe('pre_shift_meal @ 19:10'); // leave - 3.5 h
    expect(at(ev, 'leave')).toBe('leave @ 22:40'); // start - 15 - 5
  });
  it('leaves the shift meal off by default and turns it on at start + 4 h', () => {
    expect(at(ev, 'shift_meal')).toBeUndefined();
    const on = day(fixed('23:00', '07:00'), '2026-01-07', { shiftMealOn: true });
    expect(at(on, 'shift_meal')).toBe('shift_meal @ 03:00'); // Thursday 03:00 = Wed shift start 23:00 + 4 h
  });
  it('drops the first meal when it lands too close to the pre-shift meal', () => {
    // settle 150 => wake 17:45, first meal 18:15, pre-shift meal 19:10: 55 min apart < 90.
    const owner = day(fixed('23:00', '07:00'), '2026-01-06', { settleMin: 150 });
    expect(at(owner, 'first_meal')).toBeUndefined();
    expect(at(owner, 'pre_shift_meal')).toBe('pre_shift_meal @ 19:10');
    expect(at(owner, 'sleep')).toBe('sleep @ 09:45');
  });
  it('lets each meal be turned off', () => {
    const none = day(fixed('23:00', '07:00'), '2026-01-06', { firstMealOn: false, preShiftMealOn: false, postShiftSnackOn: false });
    expect(at(none, 'first_meal')).toBeUndefined();
    expect(at(none, 'pre_shift_meal')).toBeUndefined();
    expect(at(none, 'post_shift_snack')).toBeUndefined();
  });
});

describe('day shift 7 AM to 3 PM (not a night shift: sleep ends before the shift)', () => {
  const ev = day(fixed('07:00', '15:00'), '2026-01-06');
  it('wakes before leaving and sleeps the night before', () => {
    // leave 06:40; wake = leave - 60 = 05:40; sleep start = 21:40 the evening before.
    expect(at(ev, 'leave')).toBe('leave @ 06:40');
    expect(at(ev, 'wake')).toBe('wake @ 05:40');
    expect(at(ev, 'first_meal')).toBe('first_meal @ 06:10');
    expect(at(ev, 'post_shift_snack')).toBe('post_shift_snack @ 15:15');
    const prev = day(fixed('07:00', '15:00'), '2026-01-05');
    expect(at(prev, 'sleep')).toBe('sleep @ 21:40');
    expect(at(prev, 'wind_down')).toBe('wind_down @ 20:55');
    expect(at(prev, 'caffeine_cutoff')).toBe('caffeine_cutoff @ 15:40');
  });
  it('skips the pre-shift meal because it would fall during sleep', () => {
    expect(at(ev, 'pre_shift_meal')).toBeUndefined(); // 06:40 - 3.5 h = 03:10, before wake
  });
});

describe('12-hour night shift 7 PM to 7 AM', () => {
  const ev = day(fixed('19:00', '07:00'), '2026-01-06');
  it('sleeps after the shift like any night shift', () => {
    expect(at(ev, 'sleep')).toBe('sleep @ 08:45');
    expect(at(ev, 'wake')).toBe('wake @ 16:45');
    expect(at(ev, 'leave')).toBe('leave @ 18:40');
    expect(at(ev, 'first_meal')).toBe('first_meal @ 17:15');
  });
  it('skips the pre-shift meal that would land before waking (leave - 3.5 h = 15:10)', () => {
    expect(at(ev, 'pre_shift_meal')).toBeUndefined();
  });
  it('gives a 12-hour shift event that spans the whole night', () => {
    const shifts = buildTimeline({ pattern: fixed('19:00', '07:00') }, '2026-01-06', 1).filter((e) => e.kind === 'shift');
    expect(fmt(shifts[0].start)).toBe('2026-01-06 19:00');
    expect(fmt(shifts[0].end as Date)).toBe('2026-01-07 07:00');
  });
});

describe('long commute (75 min each way) on an 11 PM to 7 AM shift', () => {
  const ev = day(fixed('23:00', '07:00'), '2026-01-06', { commuteMin: 75 });
  it('shifts leave, arrival, snack and sleep by the commute', () => {
    expect(at(ev, 'leave')).toBe('leave @ 21:40'); // 23:00 - 75 - 5
    expect(at(ev, 'post_shift_snack')).toBe('post_shift_snack @ 08:15'); // 07:00 + 75
    expect(at(ev, 'sleep')).toBe('sleep @ 09:45'); // arrival 08:15 + 90
    expect(at(ev, 'wake')).toBe('wake @ 17:45');
    expect(at(ev, 'pre_shift_meal')).toBe('pre_shift_meal @ 18:10'); // 21:40 - 3.5 h
  });
  it('wind-down never starts before getting home', () => {
    const tight = day(fixed('23:00', '07:00'), '2026-01-06', { commuteMin: 75, settleMin: 20 });
    expect(at(tight, 'wind_down')).toBe('wind_down @ 08:15'); // clamped to arrival
  });
});

describe('sleep block that crosses midnight', () => {
  // 9 AM shift: leave 08:40, wake 07:40, sleep 23:40 the night before.
  const pattern = fixed('09:00', '17:00');
  it('starts one evening and ends the next morning', () => {
    const sleep = buildTimeline({ pattern }, '2026-01-05', 2).filter((e) => e.kind === 'sleep');
    const tue = sleep.find((e) => fmt(e.start) === '2026-01-05 23:40')!;
    expect(fmt(tue.end as Date)).toBe('2026-01-06 07:40');
  });
  it('is included when drawing the next day', () => {
    const next = eventsOverlappingDay({ pattern }, '2026-01-06');
    const sleep = next.find((e) => e.kind === 'sleep' && fmt(e.start) === '2026-01-05 23:40');
    expect(sleep).toBeDefined();
  });
  it('puts the caffeine cutoff 6 h before sleep start, on the earlier date', () => {
    const ev = day(pattern, '2026-01-05');
    expect(at(ev, 'caffeine_cutoff')).toBe('caffeine_cutoff @ 17:40');
  });
});
