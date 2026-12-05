import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { TasksPanel } from '../../components/TasksPanel';
import { Body, Card, Choice, Group, IconBadge, Notice, Section, Stepper, TabScreen, TimeStepper, Toggle } from '../../components/ui';
import { buildTimeline, formatDuration, resolvePrefs, toLocalDate } from '../../engine';
import { formatDateShort, formatTime } from '../../format/plan';
import { useApp } from '../../state/AppProvider';
import { useColors } from '../../theme/colors';

export default function DaysOff() {
  const { appState, updateAppState } = useApp();
  const c = useColors();
  const [now] = useState(() => new Date());
  const prefs = useMemo(() => resolvePrefs(appState?.prefs), [appState]);
  const sleeps = useMemo(() => {
    if (!appState) return [];
    return buildTimeline({ pattern: appState.pattern, prefs: appState.prefs }, toLocalDate(now), 8)
      .filter((e) => e.kind === 'sleep' && e.end);
  }, [appState, now]);
  if (!appState) return null;
  const set = (change: Partial<typeof prefs>) => void updateAppState({ prefs: { ...appState.prefs, ...change } });

  return (
    <TabScreen title="Days off">
      <Body muted>Days off are where most people lose their rhythm. These are adjustable defaults. Change anything to match how you really do it.</Body>

      <Section>Weekend tasks</Section>
      <TasksPanel />

      <Section>Suggested sleep, next 8 days</Section>
      <Card>
        {sleeps.map((s, i) => (
          <View
            key={i}
            style={[styles.sleepRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.border }]}
            accessible
            accessibilityLabel={`${s.label} ${formatDateShort(toLocalDate(s.start))}, ${formatTime(s.start)} to ${formatTime(s.end as Date)}`}
          >
            <IconBadge name={s.sleepType === 'nap' ? 'cafe-outline' : 'moon-outline'} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.sleepDay, { color: c.text }]}>{formatDateShort(toLocalDate(s.start))}</Text>
              <Text style={[styles.sleepTime, { color: c.muted }]}>
                {s.label} {formatTime(s.start)} to {formatTime(s.end as Date)}
                {s.sleepType === 'flip' ? '  (day off)' : ''}
              </Text>
            </View>
          </View>
        ))}
      </Card>

      <Section>How you handle days off</Section>
      <Choice
        label="Stay nocturnal"
        detail="Keep sleeping in the morning on days off, with a later sleep time. No full flip to days."
        selected={prefs.offDayStyle === 'nocturnal'}
        onPress={() => set({ offDayStyle: 'nocturnal' })}
      />
      <Choice
        label="Flip toward days"
        detail="Move your sleep a set amount each day toward a normal night's sleep."
        selected={prefs.offDayStyle === 'flip'}
        onPress={() => set({ offDayStyle: 'flip' })}
      />

      <Group>
        <Stepper
          label="Sleep length (8 h suggested)"
          valueText={formatDuration(prefs.sleepLengthMin)}
          decDisabled={prefs.sleepLengthMin <= 300}
          incDisabled={prefs.sleepLengthMin >= 660}
          onDec={() => set({ sleepLengthMin: prefs.sleepLengthMin - 15 })}
          onInc={() => set({ sleepLengthMin: prefs.sleepLengthMin + 15 })}
        />
        {prefs.offDayStyle === 'nocturnal' ? (
          <TimeStepper label="Sleep start on off nights" value={prefs.offNightSleepStart} onChange={(v) => set({ offNightSleepStart: v })} />
        ) : (
          <Stepper
            label="Move sleep by this much each day"
            valueText={formatDuration(prefs.flipMinutesPerDay)}
            decDisabled={prefs.flipMinutesPerDay <= 30}
            incDisabled={prefs.flipMinutesPerDay >= 240}
            onDec={() => set({ flipMinutesPerDay: prefs.flipMinutesPerDay - 30 })}
            onInc={() => set({ flipMinutesPerDay: prefs.flipMinutesPerDay + 30 })}
          />
        )}
        {prefs.offDayStyle === 'nocturnal' ? (
          <TimeStepper label="Sleep start on the last off night before work" value={prefs.lastOffNightSleepStart} onChange={(v) => set({ lastOffNightSleepStart: v })} />
        ) : (
          <TimeStepper label="Target sleep start" value={prefs.normalSleepStart} onChange={(v) => set({ normalSleepStart: v })} />
        )}
        {prefs.offDayStyle === 'nocturnal' ? (
          <Toggle label="Short nap before your first night back (optional)" value={prefs.napOn} onChange={(v) => set({ napOn: v })} />
        ) : null}
        {prefs.offDayStyle === 'nocturnal' && prefs.napOn ? (
          <Stepper
            label="Nap length"
            valueText={formatDuration(prefs.napMin)}
            decDisabled={prefs.napMin <= 30}
            incDisabled={prefs.napMin >= 150}
            onDec={() => set({ napMin: prefs.napMin - 15 })}
            onInc={() => set({ napMin: prefs.napMin + 15 })}
          />
        ) : null}
      </Group>

      <Notice>Suggested schedule. Planning tool, not medical advice.</Notice>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  sleepRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  sleepDay: { fontSize: 17, fontWeight: '800' },
  sleepTime: { fontSize: 15 },
});
