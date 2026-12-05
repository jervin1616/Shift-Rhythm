import { addDays, atMinutes, parseClock, toLocalDate, wallMinutes } from './dates';
import { resolvePrefs } from './config';
import { isNightShift, shiftsBetween } from './pattern';
import type { LocalDate, PlanEvent, PlanInput, Prefs, Shift } from './types';

const MIN = 60000;
const CONTEXT_DAYS = 21;

export interface SleepBlock {
  start: Date;
  end: Date;
  type: 'anchor' | 'flip' | 'nap';
  /** When the person gets home (night-shift sleep only). Wind-down never starts before it. */
  arrival?: Date;
  /** When the wind-down reminder window starts. */
  windDownStart: Date;
}

export interface PlanData {
  prefs: Prefs;
  shifts: Shift[];
  blocks: SleepBlock[];
}

function plusMin(d: Date, minutes: number): Date {
  return new Date(d.getTime() + minutes * MIN);
}

/** The moment to leave home for a shift: start - commute - leave buffer. */
export function leaveTime(shift: Shift, prefs: Prefs): Date {
  return plusMin(shift.start, -(prefs.commuteMin + prefs.leaveBufferMin));
}

function makeBlock(start: Date, prefs: Prefs, type: SleepBlock['type'], arrival?: Date): SleepBlock {
  const windDown = plusMin(start, -prefs.windDownMin);
  return {
    start,
    end: plusMin(start, prefs.sleepLengthMin),
    type,
    arrival,
    windDownStart: arrival && windDown < arrival ? arrival : windDown,
  };
}

/** Sleep tied to a shift: after it (night shifts) or ending before it (all others). */
function anchorBlock(shift: Shift, prefs: Prefs): SleepBlock {
  if (isNightShift(shift)) {
    const arrival = plusMin(shift.end, prefs.commuteMin);
    return makeBlock(plusMin(arrival, prefs.settleMin), prefs, 'anchor', arrival);
  }
  const wake = plusMin(leaveTime(shift, prefs), -prefs.wakeBufferMin);
  return makeBlock(plusMin(wake, -prefs.sleepLengthMin), prefs, 'anchor');
}

/**
 * Next flip sleep start: one day later on the wall clock, moved by up to
 * `step` minutes toward the target clock time along the shorter direction.
 * Wall-clock anchored, so daylight saving changes do not drift it.
 * (Replaced by the transition engine in stage 7.)
 */
function nextFlipStart(prev: Date, targetMin: number, step: number): Date {
  const prevMin = wallMinutes(prev);
  const delta = (((targetMin - prevMin) % 1440) + 1440) % 1440;
  let move = 0;
  if (delta !== 0) {
    move = delta <= 720 ? Math.min(step, delta) : -Math.min(step, 1440 - delta);
  }
  return atMinutes(toLocalDate(prev), prevMin + 1440 + move);
}

/**
 * Stay-nocturnal days off (after a night shift): each off night ends with sleep at a
 * late fixed clock time, the last one before going back at its own time, plus a short
 * nap before the first night back. Wall-clock anchored (daylight saving safe).
 */
function offNightBlocks(prev: Shift, next: Shift, anchor: SleepBlock, prefs: Prefs): SleepBlock[] {
  const nextLeave = leaveTime(next, prefs);
  const limit = isNightShift(next)
    ? plusMin(nextLeave, -prefs.wakeBufferMin)
    : new Date(next.start.getTime() - (prefs.sleepLengthMin + 60) * MIN);
  const at = (d: LocalDate, clock: string) => atMinutes(d, parseClock(clock));
  const dates: LocalDate[] = [];
  for (let d = addDays(toLocalDate(prev.end), 1), n = 0; d <= next.date && n < 30; d = addDays(d, 1), n++) dates.push(d);

  const starts: Date[] = [];
  let floor = anchor.end.getTime() + 120 * MIN;
  for (const d of dates) {
    const start = at(d, prefs.offNightSleepStart);
    if (start.getTime() < floor || start >= next.start) continue;
    if (plusMin(start, prefs.sleepLengthMin) > limit) continue;
    starts.push(start);
    floor = plusMin(start, prefs.sleepLengthMin).getTime() + 120 * MIN;
  }
  if (starts.length) {
    const lastDate = toLocalDate(starts[starts.length - 1]);
    const late = at(lastDate, prefs.lastOffNightSleepStart);
    const before = starts.length > 1 ? plusMin(starts[starts.length - 2], prefs.sleepLengthMin).getTime() + 120 * MIN : anchor.end.getTime() + 120 * MIN;
    if (late.getTime() >= before && late < next.start && plusMin(late, prefs.sleepLengthMin) <= limit) {
      starts[starts.length - 1] = late;
    }
  }
  const blocks = starts.map((s) => makeBlock(s, prefs, 'flip'));

  if (prefs.napOn && starts.length && isNightShift(next)) {
    const napStart = plusMin(nextLeave, -(prefs.napEndBeforeLeaveMin + prefs.napMin));
    const lastEnd = blocks[blocks.length - 1].end;
    if (napStart.getTime() >= lastEnd.getTime() + 120 * MIN) {
      blocks.push({
        start: napStart,
        end: plusMin(napStart, prefs.napMin),
        type: 'nap',
        windDownStart: napStart,
      });
    }
  }
  return blocks;
}

function buildBlocks(shifts: Shift[], prefs: Prefs): SleepBlock[] {
  const blocks: SleepBlock[] = [];
  const target = parseClock(prefs.normalSleepStart);
  const anchors = shifts.map((s) => anchorBlock(s, prefs));
  anchors.forEach((a) => blocks.push(a));

  for (let i = 0; i < shifts.length - 1; i++) {
    const next = shifts[i + 1];
    if (prefs.offDayStyle === 'nocturnal' && isNightShift(shifts[i])) {
      offNightBlocks(shifts[i], next, anchors[i], prefs).forEach((b) => blocks.push(b));
      continue;
    }
    const limit = isNightShift(next)
      ? plusMin(leaveTime(next, prefs), -prefs.wakeBufferMin)
      : anchors[i + 1].start;
    let prev = anchors[i].start;
    // Bounded loop: a gap never needs more than a few weeks of flip days.
    for (let n = 0; n < 30; n++) {
      const start = nextFlipStart(prev, target, prefs.flipMinutesPerDay);
      const block = makeBlock(start, prefs, 'flip');
      if (start >= next.start || block.end > limit) break;
      blocks.push(block);
      prev = start;
    }
  }
  return blocks.sort((a, b) => a.start.getTime() - b.start.getTime());
}

/** Shifts and sleep blocks around `from`, with context so edges are correct. */
export function computePlan(input: PlanInput, from: LocalDate, days: number): PlanData {
  const prefs = resolvePrefs(input.prefs);
  const shifts = shiftsBetween(
    input.pattern,
    addDays(from, -CONTEXT_DAYS),
    addDays(from, days + CONTEXT_DAYS),
  );
  return { prefs, shifts, blocks: buildBlocks(shifts, prefs) };
}

/**
 * Build the plan events whose start falls on `from` .. `from + days - 1`.
 * Events are sorted by start time.
 */
export function buildTimeline(input: PlanInput, from: LocalDate, days: number): PlanEvent[] {
  const { prefs, shifts, blocks } = computePlan(input, from, days);
  const events: PlanEvent[] = [];

  // Per sleep block: sleep, wake, wind-down, caffeine cutoff, first meal.
  const firstMeal = new Map<number, PlanEvent>();
  blocks.forEach((b, i) => {
    if (b.type === 'nap') {
      events.push({ kind: 'sleep', start: b.start, end: b.end, label: 'Nap', sleepType: 'nap' });
      events.push({ kind: 'wake', start: b.end, label: 'Nap ends' });
      return;
    }
    events.push({ kind: 'sleep', start: b.start, end: b.end, label: 'Sleep', sleepType: b.type });
    events.push({ kind: 'wake', start: b.end, label: 'Wake up' });
    events.push({ kind: 'wind_down', start: b.windDownStart, label: 'Wind down' });
    events.push({
      kind: 'caffeine_cutoff',
      start: plusMin(b.start, -prefs.caffeineCutoffBeforeSleepMin),
      label: 'Caffeine cutoff',
    });
    if (prefs.firstMealOn) {
      const meal: PlanEvent = {
        kind: 'first_meal',
        start: plusMin(b.end, prefs.firstMealAfterWakeMin),
        label: 'First meal',
      };
      firstMeal.set(i, meal);
    }
  });

  // Per shift: shift, leave, pre-shift meal, shift meal, post-shift snack.
  for (const s of shifts) {
    events.push({ kind: 'shift', start: s.start, end: s.end, label: 'Shift' });
    const leave = leaveTime(s, prefs);
    events.push({ kind: 'leave', start: leave, label: 'Leave for work' });

    if (prefs.preShiftMealOn) {
      const at = plusMin(leave, -prefs.preShiftMealBeforeLeaveMin);
      // The wake this meal belongs to: the last sleep block ending before leaving.
      let wakeIndex = -1;
      blocks.forEach((b, i) => {
        if (b.type !== 'nap' && b.end <= leave) wakeIndex = i;
      });
      // Skip when it would fall in or before sleep.
      if (wakeIndex >= 0 && at >= blocks[wakeIndex].end) {
        events.push({ kind: 'pre_shift_meal', start: at, label: 'Pre-shift meal' });
        const first = firstMeal.get(wakeIndex);
        if (first && Math.abs(first.start.getTime() - at.getTime()) < prefs.minMealGapMin * MIN) {
          firstMeal.delete(wakeIndex);
        }
      }
    }
    if (prefs.shiftMealOn) {
      events.push({ kind: 'shift_meal', start: plusMin(s.start, prefs.shiftMealAfterStartMin), label: 'Shift meal' });
    }
    if (prefs.postShiftSnackOn) {
      events.push({
        kind: 'post_shift_snack',
        start: plusMin(s.end, prefs.commuteMin + prefs.postShiftSnackAfterHomeMin),
        label: 'Post-shift snack',
      });
    }
  }
  firstMeal.forEach((e) => events.push(e));

  const lo = atMinutes(from, 0).getTime();
  const hi = atMinutes(addDays(from, days), 0).getTime();
  return events
    .filter((e) => e.start.getTime() >= lo && e.start.getTime() < hi)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}

/** Group events by the local date they start on. */
export function groupByDay(events: PlanEvent[]): Map<LocalDate, PlanEvent[]> {
  const map = new Map<LocalDate, PlanEvent[]>();
  for (const e of events) {
    const key = toLocalDate(e.start);
    const list = map.get(key) ?? [];
    list.push(e);
    map.set(key, list);
  }
  return map;
}

export interface NextSleep {
  block: PlanEvent;
  inProgress: boolean;
  /** Milliseconds until the block starts (0 when in progress). */
  msUntilStart: number;
}

/** The sleep block in progress, or the next one that starts after `now`. */
export function nextSleep(events: PlanEvent[], now: Date): NextSleep | null {
  for (const e of events) {
    if (e.kind !== 'sleep' || !e.end) continue;
    if (e.start <= now && now < e.end) return { block: e, inProgress: true, msUntilStart: 0 };
    if (e.start > now) return { block: e, inProgress: false, msUntilStart: e.start.getTime() - now.getTime() };
  }
  return null;
}

/**
 * Events to draw on one calendar day: everything that starts that day, plus
 * ranges from the day before that run past midnight into it.
 */
export function eventsOverlappingDay(input: PlanInput, date: LocalDate): PlanEvent[] {
  const dayStart = atMinutes(date, 0).getTime();
  const dayEnd = atMinutes(addDays(date, 1), 0).getTime();
  return buildTimeline(input, addDays(date, -1), 3).filter((e) => {
    const s = e.start.getTime();
    const end = e.end ? e.end.getTime() : s;
    return e.end ? s < dayEnd && end > dayStart : s >= dayStart && s < dayEnd;
  });
}
