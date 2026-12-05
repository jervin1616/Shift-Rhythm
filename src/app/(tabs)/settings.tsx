import { useRouter } from 'expo-router';
import { useState } from 'react';

import { Body, Button, Card, Notice, Screen, Section, Stepper, TimeStepper, Title, Toggle } from '../../components/ui';
import { REMINDER_LABEL, formatDuration, resolvePrefs, toLocalDate } from '../../engine';
import type { Prefs, ReminderType } from '../../engine';
import { notificationsSupported, requestReminderPermission } from '../../notifications/notify';
import { draftFromState } from '../../state/draft';
import { useApp } from '../../state/AppProvider';

type NumKey = 'commuteMin' | 'sleepLengthMin' | 'settleMin' | 'windDownMin' | 'caffeineCutoffBeforeSleepMin';
const NUMS: { key: NumKey; label: string; step: number; min: number; max: number }[] = [
  { key: 'commuteMin', label: 'Commute (one way)', step: 5, min: 0, max: 180 },
  { key: 'sleepLengthMin', label: 'Sleep length', step: 15, min: 300, max: 660 },
  { key: 'settleMin', label: 'From getting home to asleep', step: 15, min: 0, max: 360 },
  { key: 'windDownMin', label: 'Wind-down before sleep', step: 15, min: 0, max: 180 },
  { key: 'caffeineCutoffBeforeSleepMin', label: 'Caffeine cutoff before sleep', step: 30, min: 0, max: 600 },
];
const MEALS: { key: keyof Prefs; label: string }[] = [
  { key: 'firstMealOn', label: 'First meal after waking' },
  { key: 'preShiftMealOn', label: 'Pre-shift meal' },
  { key: 'shiftMealOn', label: 'Meal during shift' },
  { key: 'postShiftSnackOn', label: 'Snack after shift' },
];

export default function Settings() {
  const { appState, updateAppState, updateDraft, resetAppState } = useApp();
  const router = useRouter();
  const [denied, setDenied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  if (!appState) return null;
  const prefs = resolvePrefs(appState.prefs);
  const set = (change: Partial<Prefs>) => void updateAppState({ prefs: { ...appState.prefs, ...change } });
  const rem = appState.reminders;

  const editSchedule = () => {
    updateDraft(draftFromState(appState.pattern, appState.prefs, toLocalDate(new Date())));
    router.push('/onboarding/pattern');
  };
  const setReminders = async (on: boolean) => {
    if (on) {
      const ok = await requestReminderPermission();
      setDenied(!ok);
      await updateAppState({ reminders: { ...rem, enabled: ok, promptDismissed: true } });
    } else {
      setDenied(false);
      await updateAppState({ reminders: { ...rem, enabled: false } });
    }
  };

  return (
    <Screen>
      <Title>Settings</Title>

      <Section>Schedule</Section>
      <Button kind="secondary" label="Edit schedule" hint="Change shift days, times, commute and sleep" onPress={editSchedule} />

      <Section>Adjustable defaults</Section>
      <Body muted>These start as suggested defaults. Change any of them.</Body>
      {NUMS.map((n) => (
        <Stepper
          key={n.key}
          label={n.label}
          valueText={formatDuration(prefs[n.key])}
          decDisabled={prefs[n.key] <= n.min}
          incDisabled={prefs[n.key] >= n.max}
          onDec={() => set({ [n.key]: Math.max(n.min, prefs[n.key] - n.step) })}
          onInc={() => set({ [n.key]: Math.min(n.max, prefs[n.key] + n.step) })}
        />
      ))}
      {MEALS.map((m) => (
        <Toggle key={m.key} label={m.label} value={prefs[m.key] as boolean} onChange={(v) => set({ [m.key]: v })} />
      ))}
      <Body muted>Days off settings are on the Days off tab.</Body>

      <Section>Reminders</Section>
      {notificationsSupported ? (
        <>
          <Toggle label="Reminders" value={rem.enabled} onChange={(v) => void setReminders(v)} detail="Local only. Nothing leaves your phone. Quiet while you are scheduled to sleep." />
          {denied ? <Body muted>Notifications are off for this app. Turn them on in your phone settings, then try again.</Body> : null}
          {rem.enabled
            ? (Object.keys(rem.types) as ReminderType[]).map((k) => (
                <Toggle key={k} label={REMINDER_LABEL[k]} value={rem.types[k]} onChange={(v) => void updateAppState({ reminders: { ...rem, types: { ...rem.types, [k]: v } } })} />
              ))
            : null}
          {rem.enabled && rem.types.sunglasses ? (
            <>
              <TimeStepper label="Sunrise (adjustable default)" value={rem.sunrise} onChange={(v) => void updateAppState({ reminders: { ...rem, sunrise: v } })} />
              <TimeStepper label="Sunset (adjustable default)" value={rem.sunset} onChange={(v) => void updateAppState({ reminders: { ...rem, sunset: v } })} />
            </>
          ) : null}
          <Body muted>Reminders are scheduled ahead for about a week. Open the app every few days so they stay current.</Body>
        </>
      ) : (
        <Body muted>Reminders work on the phone app. They are not available in the web test build.</Body>
      )}

      <Section>About</Section>
      <Notice>Planning tool, not medical advice. It suggests times for you to adjust. Talk to a doctor about persistent sleep problems.</Notice>
      <Card>
        <Body>Privacy policy: link added before launch.</Body>
        <Body>Support: link added before launch.</Body>
        <Body muted>Your data stays on this phone. There are no accounts.</Body>
      </Card>
      <Body muted>Restore purchases appears here once subscriptions are added.</Body>

      <Section>Your data</Section>
      {confirmReset ? (
        <>
          <Body>This deletes your schedule, check-ins and tasks from this phone.</Body>
          <Button label="Yes, delete everything" onPress={() => void resetAppState()} />
          <Button kind="secondary" label="Cancel" onPress={() => setConfirmReset(false)} />
        </>
      ) : (
        <Button kind="secondary" label="Delete all my data" onPress={() => setConfirmReset(true)} />
      )}
    </Screen>
  );
}
