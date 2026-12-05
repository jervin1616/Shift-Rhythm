import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../../components/ui';
import { formatCountdown, getNowNext } from '../../engine';
import { formatTime } from '../../format/plan';
import { useApp } from '../../state/AppProvider';
import { useColors } from '../../theme/colors';

/** Coach home: the phase as a small label, the single next action as a big countdown. */
export default function Now() {
  const { appState } = useApp();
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
  if (!nn) return null;

  const { phaseLabel, phaseEndsAt, next, after } = nn;
  const headline = next ? next.headline : 'Nothing planned';
  const phaseLine = phaseEndsAt ? `${phaseLabel} until ${formatTime(phaseEndsAt)}` : phaseLabel;

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: c.bg }]} edges={['top']}>
      <View style={styles.center}>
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
      </View>
      <View style={styles.footer}>
        <Button kind="secondary" label="See full day" onPress={() => router.push('/today')} />
        <Text style={[styles.note, { color: c.muted }]}>Suggested schedule. Adjust anything in Settings.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', paddingHorizontal: 24, gap: 10 },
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
