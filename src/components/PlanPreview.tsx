import { StyleSheet, Text, View } from 'react-native';

import { addCalendarDays, buildTimeline, groupByDay, toLocalDate } from '../engine';
import type { PlanInput } from '../engine';
import { dayHeading, eventLine } from '../format/plan';
import { useColors } from '../theme/colors';

/** Day-by-day list of the plan. Reused as a temporary home view until Phase 5. */
export function PlanPreview({ input, days }: { input: PlanInput; days: number }) {
  const c = useColors();
  const today = toLocalDate(new Date());
  const events = buildTimeline(input, today, days);
  const byDay = groupByDay(events);

  return (
    <View style={styles.wrap}>
      {Array.from({ length: days }, (_, i) => addCalendarDays(today, i)).map((date) => {
        const list = byDay.get(date) ?? [];
        return (
          <View key={date} style={[styles.day, { borderColor: c.border, backgroundColor: c.surface }]}>
            <Text accessibilityRole="header" style={[styles.heading, { color: c.text }]}>
              {dayHeading(date, today)}
            </Text>
            {list.length === 0 ? (
              <Text style={[styles.empty, { color: c.muted }]}>Nothing planned.</Text>
            ) : (
              list.map((e, i) => {
                const line = eventLine(e);
                return (
                  <Text key={`${e.kind}-${i}`} accessibilityLabel={`${line.label}, ${line.time}`} style={[styles.line, { color: c.text }]}>
                    <Text style={styles.time}>{line.time}</Text>
                    {'   '}
                    {line.label}
                  </Text>
                );
              })
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  day: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 8 },
  heading: { fontSize: 20, fontWeight: '700' },
  line: { fontSize: 18, lineHeight: 26 },
  time: { fontWeight: '700' },
  empty: { fontSize: 17 },
});
