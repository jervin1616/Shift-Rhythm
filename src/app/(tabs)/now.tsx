import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, Body } from '../../components/ui';
import { formatCountdown, getNowNext, pendingCheckIn, resolveSuggestion, suggestChange, resolvePrefs } from '../../engine';
import { notificationsSupported, requestReminderPermission } from '../../notifications/notify';
import { formatTime } from '../../format/plan';
import { useApp } from '../../state/AppProvider';
import { useColors } from '../../theme/colors';

/** Coach home: the phase as a small label, the single next action as a big countdown. */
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

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: c.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.center}>
        <Text
          style={[styles.phase, { color: c.muted }]}
          accessibilityLabel={`Right now: ${phaseLine}`}
        >
          {phaseLabel.toUpperCase()}
        </Text>
        <Text
          accessibilityRole="header"
          accessibilityLabel={next ? `${headline}, at ${formatTime(next.at)}` : headline}
          style={[styles.headline, { color: c.text }]}
        >
          {headline}
        </Text>
        {next ? <Text style={[styles.at, { color: c.muted }]}>at {formatTime(next.at)}</Text> : null}
        {phaseEndsAt ? <Text style={[styles.sub, { color: c.muted }]}>{phaseLine}</Text> : null}
        {after ? (
          <View style={[styles.afterCard, { backgroundColor: c.surface, borderColor: c.border }]} accessible accessibilityLabel={`Then: ${after.label} at ${formatTime(after.at)}`}>
            <Text style={[styles.afterLabel, { color: c.muted }]}>Then</Text>
            <Text style={[styles.afterText, { color: c.text }]}>
              {after.label} at {formatTime(after.at)}
            </Text>
            <Text style={[styles.afterSub, { color: c.muted }]}>in {formatCountdown(after.msUntil)}</Text>
          </View>
        ) : null}

        {suggestion ? (
          <Card label={`Suggestion: ${suggestion.text}`}>
            <Text style={[styles.afterLabel, { color: c.muted }]}>Suggestion</Text>
            <Body>{suggestion.text}</Body>
            <Button label="Accept" onPress={() => void answer('accepted')} />
            <Button kind="secondary" label="No thanks" onPress={() => void answer('dismissed')} />
          </Card>
        ) : null}
        {pending ? (
          <Card>
            <Body>How did you sleep? A check-in takes about 20 seconds.</Body>
            <Button label="Check in" onPress={() => router.push('/checkin')} />
          </Card>
        ) : null}
        {showReminderPrompt ? (
          <Card>
            <Body>Want reminders for sleep, caffeine cutoff and leaving for work?</Body>
            <Button label="Turn on reminders" onPress={() => void turnOnReminders()} />
            <Button kind="secondary" label="Not now" onPress={() => void updateAppState({ reminders: { ...appState.reminders, promptDismissed: true } })} />
          </Card>
        ) : null}
      </ScrollView>
      <View style={styles.footer}>
        <Button kind="secondary" label="See full day" onPress={() => router.push('/today')} />
        <Text style={[styles.note, { color: c.muted }]}>Suggested schedule. Adjust anything in Settings.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 16, gap: 10 },
  phase: { fontSize: 16, fontWeight: '800', letterSpacing: 1.5 },
  headline: { fontSize: 44, fontWeight: '900', lineHeight: 50 },
  at: { fontSize: 20, fontWeight: '600' },
  sub: { fontSize: 18 },
  afterCard: { marginTop: 24, borderRadius: 14, borderWidth: 1, padding: 14 },
  afterLabel: { fontSize: 14, fontWeight: '700' },
  afterText: { fontSize: 20, fontWeight: '700' },
  afterSub: { fontSize: 16 },
  footer: { paddingHorizontal: 24, paddingBottom: 12, gap: 8 },
  note: { fontSize: 14, textAlign: 'center' },
});
