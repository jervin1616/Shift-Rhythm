import { TASKS } from './config';
import { addDays, atMinutes, toLocalDate } from './dates';
import type { Task } from './coachTypes';
import { computePlan, leaveTime } from './plan';
import type { PlanInput } from './types';

const MIN = 60000;

interface Range {
  start: number;
  end: number;
}

/** Candidate start times for a task, earliest first. Only on days with no shift start. */
export function candidateSlots(input: PlanInput, task: Task, tasks: Task[], now: Date): Date[] {
  const today = toLocalDate(now);
  const { prefs, shifts, blocks } = computePlan(input, today, TASKS.horizonDays);
  const duration = (task.durationMin ?? TASKS.defaultDurationMin) * MIN;
  const pad = TASKS.padMin * MIN;

  const busy: Range[] = [];
  for (const b of blocks) {
    const from = b.type === 'nap' ? b.start.getTime() : b.windDownStart.getTime();
    busy.push({ start: from - pad, end: b.end.getTime() + TASKS.afterWakeMin * MIN });
  }
  for (const s of shifts) {
    busy.push({ start: leaveTime(s, prefs).getTime() - pad, end: s.end.getTime() + prefs.commuteMin * MIN });
  }
  for (const t of tasks) {
    if (t.id === task.id || !t.scheduledAt || t.done) continue;
    const st = new Date(t.scheduledAt).getTime();
    busy.push({ start: st - pad, end: st + (t.durationMin ?? TASKS.defaultDurationMin) * MIN + pad });
  }
  busy.sort((a, b) => a.start - b.start);

  const shiftDates = new Set(shifts.map((s) => s.date));
  const out: Date[] = [];
  const roundMs = TASKS.roundMin * MIN;
  for (let i = 0; i < TASKS.horizonDays && out.length < TASKS.maxCandidates; i++) {
    const date = addDays(today, i);
    if (shiftDates.has(date)) continue;
    const dayStart = Math.max(atMinutes(date, 0).getTime(), now.getTime() + roundMs);
    const dayEnd = atMinutes(addDays(date, 1), 0).getTime();
    let cursor = Math.ceil(dayStart / roundMs) * roundMs;
    let found: number | null = null;
    for (const r of busy) {
      if (r.end <= cursor) continue;
      if (r.start >= dayEnd) break;
      if (r.start - cursor >= duration && cursor + duration <= dayEnd) {
        found = cursor;
        break;
      }
      cursor = Math.max(cursor, Math.ceil(r.end / roundMs) * roundMs);
    }
    if (found === null && cursor + duration <= dayEnd) found = cursor;
    if (found !== null) out.push(new Date(found));
  }
  return out;
}

/** The suggested start for a task (skipCount moves along the candidates). */
export function suggestSlot(input: PlanInput, task: Task, tasks: Task[], now: Date): Date | null {
  const slots = candidateSlots(input, task, tasks, now);
  if (slots.length === 0) return null;
  return slots[task.skipCount % slots.length];
}

export function starterTasks(): Task[] {
  return TASKS.starter.map((t, i) => ({
    id: `starter-${i}`,
    title: t.title,
    durationMin: t.durationMin,
    done: false,
    scheduledAt: null,
    skipCount: 0,
  }));
}
