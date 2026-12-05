import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DayChecklist, checklistItems } from '../../components/DayChecklist';
import { AppHeader, Body, Button, Card, IconBadge, Section } from '../../components/ui';
import {
  addCalendarDays, buildTimeline, formatCountdown, getNowNext, pendingCheckIn, resolvePrefs, resolveSuggestion,
  suggestChange, toLocalDate,
} from '../../engine';
import type { PlanEvent } from '../../engine';
import { formatDateShort, formatTime } from '../../format/plan';
import { notificationsSupported, requestReminderPermission } from '../../notifications/notify';
import { useApp } from '../../state/AppProvider';
import { useColors } from '../../theme/colors';

/** Put the countdown on its own line and keep '3 h 29 min' from splitting across lines. */
function breakHeadline(h: string): string {
  return h.replace(/ in (?=\d|less)/, '\nin ').replace(/(\d+) (h|min)\b/g, '$1\u00A0$2').replace(/less than 1 min/, 'less\u00A0than\u00A01\u00A0min');
}

/** Coach home: a hero card for what to do next, feed cards, and today as a checklist. */
export default function Now() {
  const { appState, updateAppState } = useApp();
  const c = useColors();
  const router = useRouter();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  const input = useMemo(
    () => (appState ? { pattern: appState.pattern, prefs: appState.prefs } : null),
    [appState],
  );
  const nn = useMemo(() => (input ? getNowNext(input, now) : null), [input, now]);
  const pending = useMemo(
    () => (input && appState ? pendingCheckIn(input, now, appState.checkins) : null),
    [input, appState, now],
  );
  const suggestion = useMemo(
    () => (appState ? suggestChange(appState.checkins, appState.suggestions, resolvePrefs(appState.prefs), now) : null),
    [appState, now],
  );
  const items = useMemo(() => {
    if (!input || !appState) return [];
    const today = toLocalDate(now);
    const tasks: PlanEvent[] = appState.tasks
      .filter((t) => t.scheduledAt && !t.done)
      .map((t) => ({ kind: 'task' as const, start: new Date(t.scheduledAt as string), label: t.title }));
    return checklistItems([...buildTimeline(input, addCalendarDays(today, -1), 3), ...tasks], now);
  }, [input, appState, now]);

  if (!nn || !appState) return null;

  const shown = suggestion && !appState.suggestions.some((x) => x.id === suggestion.id) ? [...appState.suggestions, suggestion] : appState.suggestions;
  const answer = async (status: 'accepted' | 'dismissed') => {
    if (!suggestion) return;
    const list = resolveSuggestion(shown, suggestion.id, status, new Date());
    await updateAppState({
      suggestions: list,
      ...(status === 'accepted' ? { prefs: { ...appState.prefs, ...suggestion.change } } : {}),
    });
  };
  const turnOnReminders = async () => {
    const ok = await requestReminderPermission();
    await updateAppState({ reminders: { ...appState.reminders, enabled: ok, promptDismissed: !ok } });
  };
  const showReminderPrompt = notificationsSupported && !appState.reminders.enabled && !appState.reminders.promptDismissed;

  const { phaseLabel, phaseEndsAt, next, after } = nn;
  const headline = next ? next.headline : 'Nothing planned';
  const phaseLine = phaseEndsAt ? `${phaseLabel} until ${formatTime(phaseEndsAt)}` : phaseLabel;
  const openTasks = appState.tasks.filter((t) => !t.done);
  const scheduledTasks = openTasks.filter((t) => t.scheduledAt).length;

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: c.bg }]} edges={['top']}>
      <AppHeader title="turnaround" chip={formatDateShort(toLocalDate(now))} />
      <ScrollView contentContainerStyle={styles.feed}>
        <View style={[styles.hero, { backgroundColor: c.hero }]} accessible accessibilityLabel={`Right now: ${phaseLine}. ${next ? `${headline}, at ${formatTime(next.at)}` : headline}${after ? `. Then ${after.label} at ${formatTime(after.at)}` : ''}`}>
          <View style={styles.heroChip}>
            <Text style={[styles.heroChipText, { color: c.heroText }]}>{phaseLabel.toUpperCase()}</Text>
          </View>
          <Text accessibilityRole="header" style={[styles.headline, { color: c.heroText }]}>{breakHeadline(headline)}</Text>
          {next ? <Text style={[styles.heroSub, { color: c.heroMuted }]}>at {formatTime(next.at)}</Text> : null}
          {phaseEndsAt ? <Text style={[styles.heroSub, { color: c.heroMuted }]}>{phaseLine}</Text> : null}
          {after ? (
            <View style={styles.heroThen}>
              <Text style={[styles.heroThenLabel, { color: c.heroMuted }]}>THEN</Text>
              <Text style={[styles.heroThenText, { color: c.heroText }]}>
                {after.label} at {formatTime(after.at)} · in {formatCountdown(after.msUntil)}
              </Text>
            </View>
          ) : null}
        </View>

        {suggestion ? (
          <Card label={`Suggestion: ${suggestion.text}`}>
            <View style={styles.cardRow}>
              <IconBadge name="bulb-outline" />
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: c.text }]}>Suggestion</Text>
                <Text style={[styles.cardText, { color: c.muted }]}>{suggestion.text}</Text>
              </View>
            </View>
            <View style={styles.actions}>
              <View style={{ flex: 1 }}><Button label="Accept" onPress={() => void answer('accepted')} /></View>
              <View style={{ flex: 1 }}><Button kind="secondary" label="No thanks" onPress={() => void answer('dismissed')} /></View>
            </View>
          </Card>
        ) : null}

        {pending ? (
          <Card>
            <View style={styles.cardRow}>
              <IconBadge name="bed-outline" />
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: c.text }]}>How did you sleep?</Text>
                <Text style={[styles.cardText, { color: c.muted }]}>A check-in takes about 20 seconds.</Text>
              </View>
            </View>
            <Button label="Check in" onPress={() => router.push('/checkin')} />
          </Card>
        ) : null}

        {showReminderPrompt ? (
          <Card>
            <View style={styles.cardRow}>
              <IconBadge name="notifications-outline" />
              <View style={{ flex: 1 }}>
                <Text style={[styles.cardTitle, { color: c.text }]}>Reminders</Text>
                <Text style={[styles.cardText, { color: c.muted }]}>Sleep, caffeine cutoff and leaving for work. Stored on this phone only.</Text>
              </View>
            </View>
            <View style={styles.actions}>
              <View style={{ flex: 1 }}><Button label="Turn on" onPress={() => void turnOnReminders()} /></View>
              <View style={{ flex: 1 }}><Button kind="secondary" label="Not now" onPress={() => void updateAppState({ reminders: { ...appState.reminders, promptDismissed: true } })} /></View>
            </View>
          </Card>
        ) : null}

        <Section>Your day</Section>
        <Card>
          {items.length ? <DayChecklist items={items} now={now} /> : <Body muted>Nothing planned around now.</Body>}
          <Button kind="quiet" label="See the full day" icon="chevron-forward" onPress={() => router.push('/today')} />
        </Card>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Weekend tasks. Add what you need to get done"
          onPress={() => router.push('/flip')}
          style={[styles.composer, { backgroundColor: c.surface, borderColor: c.border }]}
        >
          <IconBadge name="add" />
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: c.text }]}>What do you need to do this weekend?</Text>
            <Text style={[styles.cardText, { color: c.muted }]}>
              {openTasks.length ? `${openTasks.length} open${scheduledTasks ? `, ${scheduledTasks} scheduled` : ''}` : 'Add a task and get a suggested time'}
            </Text>
          </View>
        </Pressable>
        <Text style={[styles.note, { color: c.muted }]}>Suggested schedule. Adjust anything in Settings.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  feed: { padding: 14, gap: 12, paddingBottom: 28 },
  hero: { borderRadius: 20, padding: 18, gap: 6 },
  heroChip: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  heroChipText: { fontSize: 13, fontWeight: '800', letterSpacing: 1 },
  headline: { fontSize: 34, fontWeight: '900', lineHeight: 40, marginTop: 6 },
  heroSub: { fontSize: 17, fontWeight: '600' },
  heroThen: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.22)', gap: 2 },
  heroThenLabel: { fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  heroThenText: { fontSize: 17, fontWeight: '700' },
  cardRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  cardTitle: { fontSize: 18, fontWeight: '800' },
  cardText: { fontSize: 16, lineHeight: 22 },
  actions: { flexDirection: 'row', gap: 8 },
  composer: { flexDirection: 'row', gap: 12, alignItems: 'center', borderRadius: 16, borderWidth: 1, padding: 14 },
  note: { fontSize: 14, textAlign: 'center' },
});
