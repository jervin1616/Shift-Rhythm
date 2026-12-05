import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { DimensionValue } from 'react-native';

import { Body, Card, Notice, Screen, Section, Title } from '../../components/ui';
import { addCalendarDays, eventsOverlappingDay, toLocalDate, weeklySummary } from '../../engine';
import type { PlanEvent } from '../../engine';
import { formatDateShort, formatTimeCompact } from '../../format/plan';
import { useApp } from '../../state/AppProvider';
import { useColors, useKindColors } from '../../theme/colors';

const MIN_DAY = 1440;

function rangeText(e: PlanEvent, dayStart: number): string {
  const end = e.end as Date;
  if (e.start.getTime() < dayStart) return `${e.label}: until ${formatTimeCompact(end)} (started the day before)`;
  if (end.getTime() > dayStart + MIN_DAY * 60000) return `${e.label}: from ${formatTimeCompact(e.start)} (continues next day)`;
  return `${e.label}: ${formatTimeCompact(e.start)} to ${formatTimeCompact(end)}`;
}

function DayRow({ date, events, today }: { date: string; events: PlanEvent[]; today: boolean }) {
  const c = useColors();
  const kinds = useKindColors();
  const dayStart = new Date(`${date}T00:00:00`).getTime();
  const ranges = events.filter((e) => e.end && (e.kind === 'sleep' || e.kind === 'shift' || e.kind === 'task'));
  const spoken = ranges
    .map((e) => `${e.label} ${formatTimeCompact(e.start)} to ${formatTimeCompact(e.end as Date)}`)
    .join('. ');

  return (
    <View
      accessible
      accessibilityLabel={`${formatDateShort(date)}. ${spoken || 'Nothing planned'}`}
      style={[styles.row, { borderColor: today ? c.primary : c.border, backgroundColor: c.surface }]}
    >
      <Text style={[styles.dayName, { color: c.text }]}>{formatDateShort(date)}{today ? '  (today)' : ''}</Text>
      <View style={[styles.bar, { backgroundColor: c.bg, borderColor: c.border }]}>
        {ranges.map((e, i) => {
          const s = Math.max(0, (e.start.getTime() - dayStart) / 60000);
          const en = Math.min(MIN_DAY, ((e.end as Date).getTime() - dayStart) / 60000);
          if (en <= s) return null;
          const k = kinds[e.kind as keyof typeof kinds];
          return (
            <View
              key={`${e.kind}-${i}`}
              style={{
                position: 'absolute', top: 0, bottom: 0, borderRadius: 4, backgroundColor: k.bg,
                left: `${(s / MIN_DAY) * 100}%` as DimensionValue,
                width: `${((en - s) / MIN_DAY) * 100}%` as DimensionValue,
              }}
            />
          );
        })}
      </View>
      <View style={styles.axis}>
        {['12a', '6a', '12p', '6p'].map((t) => (
          <Text key={t} style={[styles.axisText, { color: c.muted }]}>{t}</Text>
        ))}
      </View>
      {ranges.map((e, i) => (
        <Text key={i} style={[styles.line, { color: c.text }]}>
          {rangeText(e, dayStart)}
        </Text>
      ))}
      {ranges.length === 0 ? <Text style={[styles.line, { color: c.muted }]}>Free day</Text> : null}
    </View>
  );
}

export default function Week() {
  const { appState } = useApp();
  const c = useColors();
  const [now] = useState(() => new Date());
  const today = toLocalDate(now);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addCalendarDays(today, i)), [today]);

  const data = useMemo(() => {
    if (!appState) return [];
    const input = { pattern: appState.pattern, prefs: appState.prefs };
    return days.map((d) => {
      const tasks: PlanEvent[] = appState.tasks
        .filter((t) => t.scheduledAt && !t.done && toLocalDate(new Date(t.scheduledAt)) === d)
        .map((t) => {
          const start = new Date(t.scheduledAt as string);
          return { kind: 'task' as const, start, end: new Date(start.getTime() + (t.durationMin ?? 60) * 60000), label: t.title };
        });
      return { date: d, events: [...eventsOverlappingDay(input, d), ...tasks] };
    });
  }, [appState, days]);

  const summary = useMemo(() => (appState ? weeklySummary(appState.checkins, today) : null), [appState, today]);
  if (!appState) return null;

  return (
    <Screen>
      <Title>Week</Title>
      <Section>Last 7 days</Section>
      {summary ? (
        <Card label="Weekly summary">
          <Body>Check-ins: {summary.count}</Body>
          <Body>Average sleep: {summary.avgSleepHours} h{summary.sleepEstimated ? ' (partly estimated)' : ''}</Body>
          <Body>Wake time varied by about {summary.wakeSpreadMin} min</Body>
          <Body>Cutoff and meals followed: {summary.followedPct}%</Body>
          <Body>Quality {summary.avgQuality} of 5, energy {summary.avgEnergy} of 5</Body>
          <Text style={[styles.sugg, { color: c.text }]}>{summary.suggestion}</Text>
        </Card>
      ) : (
        <Body muted>No check-ins in the last 7 days. Your summary appears here after your first check-in.</Body>
      )}
      <Section>Next 7 days</Section>
      {data.map((d) => (
        <DayRow key={d.date} date={d.date} events={d.events} today={d.date === today} />
      ))}
      <Notice>Suggested schedule. Planning tool, not medical advice. Talk to a doctor about persistent sleep problems.</Notice>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { borderRadius: 14, borderWidth: 2, padding: 12, gap: 6 },
  dayName: { fontSize: 18, fontWeight: '800' },
  bar: { height: 18, borderRadius: 6, borderWidth: 1, overflow: 'hidden' },
  axis: { flexDirection: 'row' },
  axisText: { fontSize: 12, width: '25%' },
  line: { fontSize: 16 },
  sugg: { fontSize: 18, fontWeight: '700', marginTop: 4 },
});
