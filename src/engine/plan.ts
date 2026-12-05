import { addDays, atMinutes, parseClock, toLocalDate, wallMinutes } from './dates';
import { resolvePrefs } from './defaults';
import { isNightShift, shiftsBetween } from './pattern';
import type { LocalDate, PlanEvent, PlanInput, Prefs, Shift } from './types';

const MIN = 60000;
const CONTEXT_DAYS = 21;

interface Block {
  start: Date;
  end: Date;
  type: 'anchor' | 'flip';
  /** When the person gets home (night-shift sleep only). Wind-down never fires before it. */
  arrival?: Date;
}

function plusMin(d: Date, minutes: number): Date {
  return new Date(d.getTime() + minutes * MIN);
}

function blockFrom(start: Date, prefs: Prefs, type: Block['type']): Block {
  return { start, end: plusMin(start, prefs.sleepLengthMin), type };
}

/** Sleep tied to a shift: after it (night) or ending before it (other). */
function anchorBlock(shift: Shift, prefs: Prefs): Block {
  if (isNightShift(shift)) {
    const block = blockFrom(plusMin(shift.end, prefs.commuteMin + prefs.settleMin), prefs, 'anchor');
    return { ...block, arrival: plusMin(shift.end, prefs.commuteMin) };
  }
  const wake = plusMin(shift.start, -(prefs.commuteMin + prefs.wakeBufferMin));
  return blockFrom(plusMin(wake, -prefs.sleepLengthMin), prefs, 'anchor');
}

/**
 * Next flip sleep start: one day later on the wall clock, moved by up to
 * `step` minutes toward the target clock time along the shorter direction.
 * Wall-clock anchored, so daylight saving changes do not drift it.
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

function buildBlocks(shifts: Shift[], prefs: Prefs): Block[] {
  const blocks: Block[] = [];
  const target = parseClock(prefs.normalSleepStart);
  const anchors = shifts.map((s) => anchorBlock(s, prefs));
  anchors.forEach((a) => blocks.push(a));

  for (let i = 0; i < shifts.length - 1; i++) {
    const next = shifts[i + 1];
    const nextIsNight = isNightShift(next);
    const limit = nextIsNight
      ? plusMin(next.start, -(prefs.commuteMin + prefs.wakeBufferMin))
      : anchors[i + 1].start;
    let prev = anchors[i].start;
    // Bounded loop: a gap never needs more than a few weeks of flip days.
    for (let n = 0; n < 30; n++) {
      const start = nextFlipStart(prev, target, prefs.flipMinutesPerDay);
      const block = blockFrom(start, prefs, 'flip');
      if (start >= next.start || block.end > limit) break;
      blocks.push(block);
      prev = start;
    }
  }
  return blocks.sort((a, b) => a.start.getTime() - b.start.getTime());
}

/**
 * Build the plan events whose start falls on `from` .. `from + days - 1`.
 * Events are sorted by start time.
 */
export function buildTimeline(input: PlanInput, from: LocalDate, days: number): PlanEvent[] {
  const prefs = resolvePrefs(input.prefs);
  const shifts = shiftsBetween(
    input.pattern,
    addDays(from, -CONTEXT_DAYS),
    addDays(from, days + CONTEXT_DAYS),
  );
  const blocks = buildBlocks(shifts, prefs);
  const events: PlanEvent[] = [];

  for (const s of shifts) {
    events.push({ kind: 'shift', start: s.start, end: s.end, label: 'Shift' });
  }

  blocks.forEach((b, i) => {
    events.push({ kind: 'sleep', start: b.start, end: b.end, label: 'Sleep', sleepType: b.type });
    const windDownAt = plusMin(b.start, -prefs.windDownBeforeSleepMin);
    events.push({
      kind: 'wind_down',
      start: b.arrival && windDownAt < b.arrival ? b.arrival : windDownAt,
      label: 'Wind down',
    });
    events.push({
      kind: 'caffeine_cutoff',
      start: plusMin(b.start, -prefs.caffeineCutoffBeforeSleepMin),
      label: 'Last caffeine',
    });

    const nextBlock = blocks[i + 1];
    const mealLimit = nextBlock ? plusMin(nextBlock.start, -prefs.mealCutoffBeforeSleepMin) : null;
    const main = plusMin(b.end, prefs.mainMealAfterWakeMin);
    const snack = plusMin(main, prefs.snackAfterMainMealMin);
    if (!mealLimit || main <= mealLimit) {
      events.push({ kind: 'main_meal', start: main, label: 'Main meal' });
    }
    if (!mealLimit || snack <= mealLimit) {
      events.push({ kind: 'snack', start: snack, label: 'Snack' });
    }
  });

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
