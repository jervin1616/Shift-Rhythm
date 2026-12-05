import { PHASES } from './config';
import { addDays, toLocalDate } from './dates';
import { formatCountdown } from './clock';
import { buildTimeline, computePlan, leaveTime } from './plan';
import type { EventKind, PlanInput } from './types';

export type Phase =
  | 'sleeping'
  | 'wind_down'
  | 'on_shift'
  | 'commute_to_work'
  | 'commute_home'
  | 'pre_shift'
  | 'free';

export const PHASE_LABEL: Record<Phase, string> = {
  sleeping: 'Sleeping',
  wind_down: 'Winding down',
  on_shift: 'On shift',
  commute_to_work: 'Commute to work',
  commute_home: 'Commute home',
  pre_shift: 'Pre-shift',
  free: 'Free block',
};

/** What to call each event when it is the single next action. */
export const ACTION_LABEL: Partial<Record<EventKind, string>> = {
  wake: 'Wake up',
  leave: 'Leave for work',
  caffeine_cutoff: 'Caffeine cutoff',
  wind_down: 'Start winding down',
  sleep: 'Go to sleep',
  first_meal: 'First meal',
  pre_shift_meal: 'Pre-shift meal',
  shift_meal: 'Shift meal',
  post_shift_snack: 'Post-shift snack',
};

export interface NextAction {
  kind: EventKind;
  label: string;
  at: Date;
  msUntil: number;
  /** For example 'Caffeine cutoff in 47 min'. */
  headline: string;
}

export interface NowNext {
  phase: Phase;
  phaseLabel: string;
  /** When this phase ends, or null if unknown. */
  phaseEndsAt: Date | null;
  next: NextAction | null;
  /** The action after `next`, for a quiet second line. */
  after: NextAction | null;
}

interface Segment {
  phase: Phase;
  start: Date;
  end: Date;
}

// Higher priority first when segments overlap.
const PRIORITY: Phase[] = ['sleeping', 'on_shift', 'commute_to_work', 'commute_home', 'wind_down'];

/** The current phase and the single next action, computed from the shift pattern. */
export function getNowNext(input: PlanInput, now: Date): NowNext {
  const today = toLocalDate(now);
  const from = addDays(today, -1);
  const { prefs, shifts, blocks } = computePlan(input, from, 4);

  const segs: Segment[] = [];
  for (const b of blocks) {
    segs.push({ phase: 'sleeping', start: b.start, end: b.end });
    segs.push({ phase: 'wind_down', start: b.windDownStart, end: b.start });
  }
  for (const s of shifts) {
    segs.push({ phase: 'on_shift', start: s.start, end: s.end });
    segs.push({ phase: 'commute_to_work', start: leaveTime(s, prefs), end: s.start });
    segs.push({
      phase: 'commute_home',
      start: s.end,
      end: new Date(s.end.getTime() + prefs.commuteMin * 60000),
    });
  }

  const t = now.getTime();
  const active = segs.filter((g) => g.start.getTime() <= t && t < g.end.getTime());
  let phase: Phase = 'free';
  let phaseEndsAt: Date | null = null;
  for (const p of PRIORITY) {
    const hit = active.find((g) => g.phase === p);
    if (hit) {
      phase = p;
      phaseEndsAt = hit.end;
      break;
    }
  }

  if (phase === 'free') {
    const upcoming = segs.filter((g) => g.start.getTime() > t).sort((a, b) => a.start.getTime() - b.start.getTime());
    const nextLeave = shifts
      .map((s) => leaveTime(s, prefs))
      .filter((l) => l.getTime() > t)
      .sort((a, b) => a.getTime() - b.getTime())[0];
    if (nextLeave && nextLeave.getTime() - t <= PHASES.preShiftWindowMin * 60000) {
      phase = 'pre_shift';
      phaseEndsAt = nextLeave;
    } else {
      phaseEndsAt = upcoming[0]?.start ?? null;
    }
  }

  const actions: NextAction[] = buildTimeline(input, from, 4)
    .filter((e) => e.start.getTime() > t && ACTION_LABEL[e.kind])
    .map((e) => {
      const label = e.kind === 'sleep' && e.sleepType === 'nap' ? 'Start pre-shift nap' : (ACTION_LABEL[e.kind] as string);
      const msUntil = e.start.getTime() - t;
      return { kind: e.kind, label, at: e.start, msUntil, headline: `${label} in ${formatCountdown(msUntil)}` };
    });

  return { phase, phaseLabel: PHASE_LABEL[phase], phaseEndsAt, next: actions[0] ?? null, after: actions[1] ?? null };
}
