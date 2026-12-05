import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Body, Button, Choice, ErrorText, Label, Screen, Stepper, TimeStepper, Title } from '../../components/ui';
import { formatClock12 } from '../../engine';
import type { ShiftTimes, Weekday } from '../../engine';
import { formatDateShort } from '../../format/plan';
import { WEEKDAY_NAMES, stepDate, validateDraft } from '../../state/draft';
import { useApp } from '../../state/AppProvider';
import { useColors } from '../../theme/colors';

const ORDER: Weekday[] = [1, 2, 3, 4, 5, 6, 0];

function DayChip({ day, on, onPress }: { day: Weekday; on: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={WEEKDAY_NAMES[day]}
      aria-checked={on}
      onPress={onPress}
      style={[styles.chip, { borderColor: on ? c.primary : c.border, backgroundColor: on ? c.primary : c.bg }]}
    >
      <Text style={[styles.chipText, { color: on ? c.onPrimary : c.text }]}>{WEEKDAY_NAMES[day].slice(0, 3)}</Text>
    </Pressable>
  );
}

export default function Details() {
  const router = useRouter();
  const { draft, updateDraft } = useApp();
  const errors = validateDraft(draft);

  const toggleFixed = (day: Weekday) =>
    updateDraft({
      fixedDays: draft.fixedDays.includes(day) ? draft.fixedDays.filter((d) => d !== day) : [...draft.fixedDays, day],
    });
  const setTimes = (patch: Partial<ShiftTimes>) => updateDraft({ times: { ...draft.times, ...patch } });
  const toggleCustom = (day: Weekday) => {
    const next = { ...draft.perDay };
    if (next[day]) delete next[day];
    else next[day] = { ...draft.times };
    updateDraft({ perDay: next });
  };
  const setCustom = (day: Weekday, patch: Partial<ShiftTimes>) =>
    updateDraft({ perDay: { ...draft.perDay, [day]: { ...(draft.perDay[day] as ShiftTimes), ...patch } } });

  return (
    <Screen
      footer={
        <>
          {errors.map((e) => <ErrorText key={e}>{e}</ErrorText>)}
          <Button label="Next" disabled={errors.length > 0} onPress={() => router.push('/onboarding/basics')} />
          <Button kind="secondary" label="Back" onPress={() => router.back()} />
        </>
      }
    >
      {draft.kind === 'fixed' ? (
        <>
          <Title>Your work days</Title>
          <Body muted>Pick the day each shift STARTS. A night shift that starts Monday at 11 PM counts as Monday.</Body>
          <View style={styles.chips}>
            {ORDER.map((d) => <DayChip key={d} day={d} on={draft.fixedDays.includes(d)} onPress={() => toggleFixed(d)} />)}
          </View>
          <TimeStepper label="Shift starts" value={draft.times.start} onChange={(v) => setTimes({ start: v })} />
          <TimeStepper label="Shift ends" value={draft.times.end} onChange={(v) => setTimes({ end: v })} />
        </>
      ) : null}

      {draft.kind === 'cycle' ? (
        <>
          <Title>Your cycle</Title>
          <Body muted>Choose how many days you work, then rest, and the date your first shift of a work run starts.</Body>
          <Stepper
            label="Days on" valueText={String(draft.onDays)}
            onDec={() => updateDraft({ onDays: Math.max(1, draft.onDays - 1) })}
            onInc={() => updateDraft({ onDays: Math.min(14, draft.onDays + 1) })}
            decDisabled={draft.onDays <= 1} incDisabled={draft.onDays >= 14}
          />
          <Stepper
            label="Days off" valueText={String(draft.offDays)}
            onDec={() => updateDraft({ offDays: Math.max(1, draft.offDays - 1) })}
            onInc={() => updateDraft({ offDays: Math.min(14, draft.offDays + 1) })}
            decDisabled={draft.offDays <= 1} incDisabled={draft.offDays >= 14}
          />
          <Stepper
            label="Start date, by day" valueText={formatDateShort(draft.cycleStart)}
            onDec={() => updateDraft({ cycleStart: stepDate(draft.cycleStart, -1) })}
            onInc={() => updateDraft({ cycleStart: stepDate(draft.cycleStart, 1) })}
          />
          <Stepper
            label="Start date, by week" valueText={formatDateShort(draft.cycleStart)}
            onDec={() => updateDraft({ cycleStart: stepDate(draft.cycleStart, -7) })}
            onInc={() => updateDraft({ cycleStart: stepDate(draft.cycleStart, 7) })}
          />
          <TimeStepper label="Shift starts" value={draft.times.start} onChange={(v) => setTimes({ start: v })} />
          <TimeStepper label="Shift ends" value={draft.times.end} onChange={(v) => setTimes({ end: v })} />
        </>
      ) : null}

      {draft.kind === 'custom' ? (
        <>
          <Title>Your week</Title>
          <Body muted>Turn on each day a shift starts, then set its times.</Body>
          {ORDER.map((day) => {
            const t = draft.perDay[day];
            return (
              <View key={day} style={styles.customDay}>
                <Choice
                  role="checkbox"
                  label={WEEKDAY_NAMES[day]}
                  detail={t ? `${formatClock12(t.start)} to ${formatClock12(t.end)}` : 'Off'}
                  selected={!!t}
                  onPress={() => toggleCustom(day)}
                />
                {t ? (
                  <>
                    <Label>{WEEKDAY_NAMES[day]} times</Label>
                    <TimeStepper label={`${WEEKDAY_NAMES[day]} start`} value={t.start} onChange={(v) => setCustom(day, { start: v })} />
                    <TimeStepper label={`${WEEKDAY_NAMES[day]} end`} value={t.end} onChange={(v) => setCustom(day, { end: v })} />
                  </>
                ) : null}
              </View>
            );
          })}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 52, minWidth: 72, flexGrow: 1, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontSize: 18, fontWeight: '700' },
  customDay: { gap: 12 },
});
