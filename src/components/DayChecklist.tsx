import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import type { EventKind, PlanEvent } from '../engine';
import { formatTime } from '../format/plan';
import { useColors } from '../theme/colors';

export interface ChecklistItem {
  key: string;
  label: string;
  /** Text under the label, such as '9:45 AM to 5:45 PM'. */
  time: string;
  at: number;
  kind: EventKind;
}

const SHOWN: EventKind[] = ['wake', 'first_meal', 'pre_shift_meal', 'leave', 'shift', 'shift_meal', 'post_shift_snack', 'caffeine_cutoff', 'wind_down', 'sleep', 'task'];

/** Plan events around `now` as a checklist: what was done, what is next, what is queued. */
export function checklistItems(events: PlanEvent[], now: Date, behindMs = 6 * 3600000, aheadMs = 20 * 3600000): ChecklistItem[] {
  const t = now.getTime();
  return events
    .filter((e) => SHOWN.includes(e.kind) && e.start.getTime() >= t - behindMs && e.start.getTime() <= t + aheadMs)
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .map((e, i) => ({
      key: `${e.kind}-${e.start.getTime()}-${i}`,
      label: e.kind === 'shift' ? 'Shift' : e.label,
      time: e.end ? `${formatTime(e.start)} to ${formatTime(e.end)}` : formatTime(e.start),
      at: e.start.getTime(),
      kind: e.kind,
    }));
}

/** Vertical timeline: green check for done, ringed dot for next, outline for later. */
export function DayChecklist({ items, now }: { items: ChecklistItem[]; now: Date }) {
  const c = useColors();
  const t = now.getTime();
  const nextIdx = items.findIndex((it) => it.at > t);
  return (
    <View accessibilityLabel="Your day, as a checklist">
      {items.map((it, i) => {
        const past = it.at <= t;
        const next = i === nextIdx;
        return (
          <View key={it.key} style={styles.row} accessible accessibilityLabel={`${it.label}, ${it.time}${past ? ', done' : next ? ', next' : ''}`}>
            <View style={styles.rail}>
              <View
                style={[
                  styles.dot,
                  past && { backgroundColor: c.success, borderColor: c.success },
                  next && { borderColor: c.primary, borderWidth: 3, backgroundColor: c.surface },
                  !past && !next && { borderColor: c.border },
                ]}
              >
                {past ? <Ionicons name="checkmark" size={16} color={c.surface} /> : null}
              </View>
              {i < items.length - 1 ? <View style={[styles.line, { backgroundColor: c.border }]} /> : null}
            </View>
            <View style={[styles.text, past && { opacity: 0.6 }]}>
              <Text style={[styles.label, { color: next ? c.primary : c.text }]}>{it.label}{next ? '  · next' : ''}</Text>
              <Text style={[styles.time, { color: c.muted }]}>{it.time}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, minHeight: 56 },
  rail: { width: 28, alignItems: 'center' },
  dot: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  line: { width: 2, flex: 1, marginVertical: 2 },
  text: { flex: 1, paddingBottom: 14 },
  label: { fontSize: 17, fontWeight: '700' },
  time: { fontSize: 15 },
});
