import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppHeader, Body, Card, Chip, Notice, Section } from '../../components/ui';
import { SafeAreaView } from 'react-native-safe-area-context';
import { addCalendarDays, eventsOverlappingDay, toLocalDate, weeklySummary } from '../../engine';
import type { PlanEvent } from '../../engine';
import { formatDateShort } from '../../format/plan';
import { useApp } from '../../state/AppProvider';
import { useColors, useKindColors } from '../../theme/colors';

const HOUR = 16;
const GUTTER = 34;
const HEAD = 52;
const LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const HOUR_MARKS: [number, string][] = [[0, '12a'], [6, '6a'], [12, '12p'], [18, '6p']];

function Stat({ value, label }: { value: string; label: string }) {
  const c = useColors();
  return (
    <View style={[styles.stat, { backgroundColor: c.surface2 }]}>
      <Text style={[styles.statValue, { color: c.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: c.muted }]}>{label}</Text>
    </View>
  );
}

export default function Week() {
  const { appState } = useApp();
  const c = useColors();
  const kinds = useKindColors();
  const router = useRouter();
  const [now] = useState(() => new Date());
  const [width, setWidth] = useState(358);
  const today = toLocalDate(now);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addCalendarDays(today, i)), [today]);

  const columns = useMemo(() => {
    if (!appState) return [];
    const input = { pattern: appState.pattern, prefs: appState.prefs };
    return days.map((d) => {
      const tasks: PlanEvent[] = appState.tasks
        .filter((t) => t.scheduledAt && !t.done && toLocalDate(new Date(t.scheduledAt)) === d)
        .map((t) => {
          const start = new Date(t.scheduledAt as string);
          return { kind: 'task' as const, start, end: new Date(start.getTime() + (t.durationMin ?? 60) * 60000), label: t.title };
        });
      return { date: d, events: [...eventsOverlappingDay(input, d), ...tasks].filter((e) => e.end && ['sleep', 'shift', 'task'].includes(e.kind)) };
    });
  }, [appState, days]);

  const summary = useMemo(() => (appState ? weeklySummary(appState.checkins, today) : null), [appState, today]);
  if (!appState) return null;

  const colW = Math.max(30, Math.floor((width - GUTTER) / 7));
  const gridH = 24 * HOUR;
  const nowTop = ((now.getHours() * 60 + now.getMinutes()) / 60) * HOUR;
  const range = `${formatDateShort(days[0]).replace(/^\w+, /, '')} to ${formatDateShort(days[6]).replace(/^\w+, /, '')}`;

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: c.bg }]} edges={['top']}>
      <AppHeader title="Week" chip={range} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          <View
            onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
            accessibilityLabel="Week calendar. Tap a day to open it."
          >
            <View style={{ flexDirection: 'row', height: HEAD }}>
              <View style={{ width: GUTTER }} />
              {days.map((d) => {
                const dt = new Date(`${d}T12:00:00`);
                const isToday = d === today;
                return (
                  <Pressable
                    key={d}
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${formatDateShort(d)}`}
                    onPress={() => router.push({ pathname: '/today', params: { date: d } })}
                    style={{ width: colW, alignItems: 'center', gap: 2, paddingTop: 2 }}
                  >
                    <Text style={[styles.letter, { color: isToday ? c.primary : c.muted }]}>{LETTERS[dt.getDay()]}</Text>
                    <View style={[styles.dayNum, isToday && { backgroundColor: c.primary }]}>
                      <Text style={[styles.dayNumText, { color: isToday ? c.onPrimary : c.text }]}>{dt.getDate()}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <View style={{ height: gridH, flexDirection: 'row' }}>
              <View style={{ width: GUTTER }}>
                {HOUR_MARKS.map(([h, label]) => (
                  <Text key={h} style={[styles.hourLabel, { color: c.muted, top: h * HOUR - 6 }]}>{label}</Text>
                ))}
              </View>
              <View style={{ width: colW * 7, height: gridH }}>
                {HOUR_MARKS.map(([h]) => (
                  <View key={h} style={[styles.hline, { top: h * HOUR, backgroundColor: c.border }]} />
                ))}
                {columns.map((col, i) => {
                  const dayStart = new Date(`${col.date}T00:00:00`).getTime();
                  return (
                    <Pressable
                      key={col.date}
                      accessibilityRole="button"
                      accessibilityLabel={`${formatDateShort(col.date)}: ${col.events.map((e) => e.label).join(', ') || 'free'}`}
                      onPress={() => router.push({ pathname: '/today', params: { date: col.date } })}
                      style={[
                        styles.col,
                        { left: i * colW, width: colW, borderLeftColor: c.border, backgroundColor: col.date === today ? c.surface2 : 'transparent' },
                      ]}
                    >
                      {col.events.map((e, k) => {
                        const s = Math.max(0, (e.start.getTime() - dayStart) / 60000);
                        const en = Math.min(1440, ((e.end as Date).getTime() - dayStart) / 60000);
                        if (en <= s) return null;
                        const kc = kinds[e.kind as keyof typeof kinds];
                        return (
                          <View
                            key={`${e.kind}-${k}`}
                            style={{ position: 'absolute', left: 2, right: 2, top: (s / 60) * HOUR, height: Math.max(4, ((en - s) / 60) * HOUR), borderRadius: 5, backgroundColor: kc.bg }}
                          />
                        );
                      })}
                    </Pressable>
                  );
                })}
                <View pointerEvents="none" style={[styles.nowLine, { top: nowTop, backgroundColor: c.danger }]} />
              </View>
            </View>
          </View>
          <View style={styles.legend}>
            <View style={styles.legendItem}><View style={[styles.swatch, { backgroundColor: kinds.sleep.bg }]} /><Text style={[styles.legendText, { color: c.muted }]}>Sleep</Text></View>
            <View style={styles.legendItem}><View style={[styles.swatch, { backgroundColor: kinds.shift.bg }]} /><Text style={[styles.legendText, { color: c.muted }]}>Shift</Text></View>
            <View style={styles.legendItem}><View style={[styles.swatch, { backgroundColor: kinds.task.bg }]} /><Text style={[styles.legendText, { color: c.muted }]}>Task</Text></View>
            <View style={styles.legendItem}><View style={[styles.swatch, { backgroundColor: c.danger, height: 3 }]} /><Text style={[styles.legendText, { color: c.muted }]}>Now</Text></View>
          </View>
        </Card>

        <Section>Last 7 days</Section>
        {summary ? (
          <Card label={`Weekly summary. ${summary.suggestion}`}>
            <View style={styles.stats}>
              <Stat value={`${summary.avgSleepHours} h`} label={summary.sleepEstimated ? 'avg sleep (partly estimated)' : 'avg sleep'} />
              <Stat value={`${summary.wakeSpreadMin} min`} label="wake time spread" />
              <Stat value={`${summary.followedPct}%`} label="cutoff and meals" />
            </View>
            <View style={styles.chips}>
              <Chip label={`${summary.count} check-ins`} />
              <Chip label={`quality ${summary.avgQuality}/5`} />
              <Chip label={`energy ${summary.avgEnergy}/5`} />
            </View>
            <Text style={[styles.sugg, { color: c.text }]}>{summary.suggestion}</Text>
          </Card>
        ) : (
          <Body muted>No check-ins yet. Your summary shows up here after your first check-in.</Body>
        )}
        <Notice>Suggested schedule. Planning tool, not medical advice. Talk to a doctor about persistent sleep problems.</Notice>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 14, gap: 12, paddingBottom: 28 },
  letter: { fontSize: 13, fontWeight: '800' },
  dayNum: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  dayNumText: { fontSize: 15, fontWeight: '800' },
  hourLabel: { position: 'absolute', right: 4, fontSize: 11, fontWeight: '600' },
  hline: { position: 'absolute', left: 0, right: 0, height: StyleSheet.hairlineWidth },
  col: { position: 'absolute', top: 0, bottom: 0, borderLeftWidth: StyleSheet.hairlineWidth, borderRadius: 4 },
  nowLine: { position: 'absolute', left: 0, right: 0, height: 2 },
  legend: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 14, height: 14, borderRadius: 4 },
  legendText: { fontSize: 14, fontWeight: '600' },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, borderRadius: 14, padding: 10, gap: 2 },
  statValue: { fontSize: 20, fontWeight: '900' },
  statLabel: { fontSize: 12, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sugg: { fontSize: 17, fontWeight: '700' },
});
