import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';

import { Body, Button, Choice, Label, Rating, Screen, Title } from '../components/ui';
import { makeCheckIn, pendingCheckIn } from '../engine';
import type { CheckIn } from '../engine';
import { formatDateShort, formatTime } from '../format/plan';
import { useApp } from '../state/AppProvider';
import { useColors } from '../theme/colors';

/** Under 20 seconds: fall-asleep and wake times (already filled in), 3 taps, save. */
export default function CheckInScreen() {
  const { appState, updateAppState } = useApp();
  const router = useRouter();
  const c = useColors();
  const [now] = useState(() => new Date());
  const pending = useMemo(
    () => (appState ? pendingCheckIn({ pattern: appState.pattern, prefs: appState.prefs }, now, appState.checkins) : null),
    [appState, now],
  );
  const [offsetMin, setOffsetMin] = useState(0);
  const [sleepOffsetMin, setSleepOffsetMin] = useState(0);
  const [quality, setQuality] = useState<number | null>(null);
  const [energy, setEnergy] = useState<number | null>(null);
  const [followed, setFollowed] = useState<CheckIn['followed'] | null>(null);
  const [saving, setSaving] = useState(false);

  if (!appState) return null;
  if (!pending) {
    return (
      <Screen footer={<Button label="Back" onPress={() => router.back()} />}>
        <Title>Check-in</Title>
        <Body muted>Nothing to check in on right now. A check-in shows up after you wake up.</Body>
      </Screen>
    );
  }

  const actual = new Date(pending.plannedWake.getTime() + offsetMin * 60000);
  const fellAsleep = new Date(pending.plannedSleepStart.getTime() + sleepOffsetMin * 60000);
  const ready = quality !== null && energy !== null && followed !== null;

  const save = async () => {
    if (!ready) return;
    setSaving(true);
    const row = makeCheckIn(pending, now, actual, quality, energy, followed, fellAsleep);
    await updateAppState({ checkins: [...appState.checkins.filter((x) => x.date !== row.date), row] });
    router.back();
  };

  return (
    <Screen
      footer={
        <>
          <Button label={saving ? 'Saving...' : 'Save check-in'} disabled={!ready || saving} onPress={() => void save()} />
          <Button kind="secondary" label="Skip" disabled={saving} onPress={() => router.back()} />
        </>
      }
    >
      <Title>How did it go?</Title>
      <Body muted>{formatDateShort(pending.date)}. Nothing here is graded. It helps tune your suggested schedule.</Body>

      <View style={{ gap: 8 }}>
        <Label>You fell asleep at</Label>
        <Text accessibilityLabel={`Fell asleep at ${formatTime(fellAsleep)}`} style={{ color: c.text, fontSize: 26, fontWeight: '800' }}>
          {formatTime(fellAsleep)}
          {sleepOffsetMin === 0 ? '  (as planned)' : ''}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Button kind="secondary" label="1 h earlier" onPress={() => setSleepOffsetMin(sleepOffsetMin - 60)} /></View>
          <View style={{ flex: 1 }}><Button kind="secondary" label="15 min earlier" onPress={() => setSleepOffsetMin(sleepOffsetMin - 15)} /></View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Button kind="secondary" label="15 min later" onPress={() => setSleepOffsetMin(sleepOffsetMin + 15)} /></View>
          <View style={{ flex: 1 }}><Button kind="secondary" label="1 h later" onPress={() => setSleepOffsetMin(sleepOffsetMin + 60)} /></View>
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <Label>You woke up at</Label>
        <Text accessibilityLabel={`Woke up at ${formatTime(actual)}`} style={{ color: c.text, fontSize: 26, fontWeight: '800' }}>
          {formatTime(actual)}
          {offsetMin === 0 ? '  (as planned)' : ''}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Button kind="secondary" label="15 min earlier" onPress={() => setOffsetMin(offsetMin - 15)} /></View>
          <View style={{ flex: 1 }}><Button kind="secondary" label="15 min later" onPress={() => setOffsetMin(offsetMin + 15)} /></View>
        </View>
      </View>

      <Rating label="Sleep quality" value={quality} onChange={setQuality} low="1 poor" high="5 great" />
      <Rating label="Energy now" value={energy} onChange={setEnergy} low="1 low" high="5 high" />

      <View style={{ gap: 8 }}>
        <Label>Caffeine cutoff and meals followed?</Label>
        {(['yes', 'partly', 'no'] as const).map((v) => (
          <Choice key={v} label={v === 'yes' ? 'Yes' : v === 'partly' ? 'Partly' : 'No'} selected={followed === v} onPress={() => setFollowed(v)} />
        ))}
      </View>
    </Screen>
  );
}
