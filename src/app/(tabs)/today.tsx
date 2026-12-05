import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader, Button } from '../../components/ui';
import { DayTimeline, HOUR_HEIGHT } from '../../components/DayTimeline';
import { addCalendarDays, buildTimeline, eventsOverlappingDay, nextSleep, toLocalDate } from '../../engine';
import { formatCountdown } from '../../format/dayLayout';
import { dayHeading, formatTime } from '../../format/plan';
import { useApp } from '../../state/AppProvider';
import { useColors } from '../../theme/colors';

export default function Today() {
  const { appState } = useApp();
  const c = useColors();
  const [now, setNow] = useState(() => new Date());
  const { date: dateParam } = useLocalSearchParams<{ date?: string }>();
  const [viewDate, setViewDate] = useState(() => (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : toLocalDate(new Date())));
  // A tap on a day in the Week tab passes ?date=. Adjust state while rendering (React's pattern for props).
  const [seenParam, setSeenParam] = useState(dateParam);
  if (dateParam !== seenParam) {
    setSeenParam(dateParam);
    if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) setViewDate(dateParam);
  }
  const scroller = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const input = useMemo(
    () => (appState ? { pattern: appState.pattern, prefs: appState.prefs } : null),
    [appState],
  );
  const today = toLocalDate(now);
  const isToday = viewDate === today;
  const dayEvents = useMemo(() => {
    if (!input || !appState) return [];
    const tasks = appState.tasks
      .filter((t) => t.scheduledAt && !t.done && toLocalDate(new Date(t.scheduledAt)) === viewDate)
      .map((t) => {
        const start = new Date(t.scheduledAt as string);
        return { kind: 'task' as const, start, end: new Date(start.getTime() + (t.durationMin ?? 60) * 60000), label: t.title };
      });
    return [...eventsOverlappingDay(input, viewDate), ...tasks];
  }, [input, appState, viewDate]);
  const upcoming = useMemo(
    () => (input ? nextSleep(buildTimeline(input, addCalendarDays(today, -1), 5), now) : null),
    [input, today, now],
  );

  // Scroll to about an hour before the current time (today) or the first event (other days).
  useEffect(() => {
    const first = dayEvents.length ? Math.min(...dayEvents.map((e) => (e.start.getDate() === Number(viewDate.slice(8)) ? e.start.getHours() * 60 + e.start.getMinutes() : 0))) : 8 * 60;
    const focusMin = isToday ? now.getHours() * 60 + now.getMinutes() : first;
    const y = Math.max(0, (focusMin / 60 - 1) * HOUR_HEIGHT);
    const t = setTimeout(() => scroller.current?.scrollTo({ y, animated: false }), 50);
    return () => clearTimeout(t);
    // Only re-scroll when the viewed day changes, not on every clock tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewDate, dayEvents.length]);

  if (!input) return null;

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: c.bg }]} edges={['top']}>
      <AppHeader title="Day" />
      <View style={styles.header}>
        <View style={styles.headRow}>
          <Pressable accessibilityRole="button" accessibilityLabel="Previous day" onPress={() => setViewDate(addCalendarDays(viewDate, -1))} style={[styles.chev, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text style={[styles.chevText, { color: c.text }]}>{'\u2039'}</Text>
          </Pressable>
          <Text accessibilityRole="header" style={[styles.heading, { color: c.text }]}>{dayHeading(viewDate, today)}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Next day" onPress={() => setViewDate(addCalendarDays(viewDate, 1))} style={[styles.chev, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text style={[styles.chevText, { color: c.text }]}>{'\u203A'}</Text>
          </Pressable>
        </View>
        {!isToday ? <Button kind="secondary" label="Back to today" onPress={() => setViewDate(today)} /> : null}
        <View
          style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}
          accessible
          accessibilityLabel={
            upcoming
              ? upcoming.inProgress
                ? `Sleeping now. Wake at ${formatTime(upcoming.block.end as Date)}`
                : `Next sleep in ${formatCountdown(upcoming.msUntilStart)}, at ${formatTime(upcoming.block.start)}`
              : 'No sleep block planned'
          }
        >
          <Text style={[styles.cardLabel, { color: c.muted }]}>{upcoming?.inProgress ? 'Sleeping now' : 'Next sleep'}</Text>
          <Text style={[styles.cardValue, { color: c.text }]}>
            {upcoming
              ? upcoming.inProgress
                ? `Wake at ${formatTime(upcoming.block.end as Date)}`
                : `in ${formatCountdown(upcoming.msUntilStart)}`
              : 'Nothing planned'}
          </Text>
          {upcoming && !upcoming.inProgress ? (
            <Text style={[styles.cardSub, { color: c.muted }]}>
              {formatTime(upcoming.block.start)} to {formatTime(upcoming.block.end as Date)}
            </Text>
          ) : null}
        </View>
      </View>
      <ScrollView ref={scroller} contentContainerStyle={styles.scroll}>
        <DayTimeline events={dayEvents} date={viewDate} nowMinutes={isToday ? now.getHours() * 60 + now.getMinutes() : null} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingHorizontal: 16, paddingTop: 8, gap: 10 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heading: { fontSize: 22, fontWeight: '800', flex: 1, textAlign: 'center' },
  chev: { width: 48, height: 48, borderRadius: 24, borderWidth: 0, alignItems: 'center', justifyContent: 'center' },
  chevText: { fontSize: 32, fontWeight: '700', marginTop: -4 },
  card: { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, gap: 0 },
  cardLabel: { fontSize: 15, fontWeight: '700' },
  cardValue: { fontSize: 26, fontWeight: '800' },
  cardSub: { fontSize: 16 },
  scroll: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 },
});
