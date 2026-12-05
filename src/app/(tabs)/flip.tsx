import { useMemo, useState } from 'react';

import { TasksPanel } from '../../components/TasksPanel';
import { Body, Card, Choice, Notice, Screen, Section, Stepper, TimeStepper, Title, Toggle } from '../../components/ui';
import { buildTimeline, formatDuration, resolvePrefs, toLocalDate } from '../../engine';
import { formatDateShort, formatTime } from '../../format/plan';
import { useApp } from '../../state/AppProvider';

export default function DaysOff() {
  const { appState, updateAppState } = useApp();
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
    <Screen>
      <Title>Days off</Title>
      <Body muted>Days off are where most people lose their rhythm. These are adjustable defaults. Change anything to match how you really do it.</Body>

      <Section>Suggested sleep, next 8 days</Section>
      {sleeps.map((s, i) => (
        <Card key={i} label={`${s.label} ${formatDateShort(toLocalDate(s.start))}, ${formatTime(s.start)} to ${formatTime(s.end as Date)}`}>
          <Body>
            {formatDateShort(toLocalDate(s.start))}: {s.label} {formatTime(s.start)} to {formatTime(s.end as Date)}
            {s.sleepType === 'flip' ? '  (day off)' : ''}
          </Body>
        </Card>
      ))}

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

      <Stepper
        label="Sleep length (adjustable default, 8 h suggested)"
        valueText={formatDuration(prefs.sleepLengthMin)}
        decDisabled={prefs.sleepLengthMin <= 300}
        incDisabled={prefs.sleepLengthMin >= 660}
        onDec={() => set({ sleepLengthMin: prefs.sleepLengthMin - 15 })}
        onInc={() => set({ sleepLengthMin: prefs.sleepLengthMin + 15 })}
      />
      {prefs.offDayStyle === 'nocturnal' ? (
        <>
          <TimeStepper label="Sleep start on off nights (adjustable default)" value={prefs.offNightSleepStart} onChange={(v) => set({ offNightSleepStart: v })} />
          <TimeStepper label="Sleep start on the last off night before work (adjustable default)" value={prefs.lastOffNightSleepStart} onChange={(v) => set({ lastOffNightSleepStart: v })} />
          <Toggle label="Short nap before your first night back (optional)" value={prefs.napOn} onChange={(v) => set({ napOn: v })} />
          {prefs.napOn ? (
            <Stepper
              label="Nap length"
              valueText={formatDuration(prefs.napMin)}
              decDisabled={prefs.napMin <= 30}
              incDisabled={prefs.napMin >= 150}
              onDec={() => set({ napMin: prefs.napMin - 15 })}
              onInc={() => set({ napMin: prefs.napMin + 15 })}
            />
          ) : null}
        </>
      ) : (
        <>
          <Stepper
            label="Move sleep by this much each day"
            valueText={formatDuration(prefs.flipMinutesPerDay)}
            decDisabled={prefs.flipMinutesPerDay <= 30}
            incDisabled={prefs.flipMinutesPerDay >= 240}
            onDec={() => set({ flipMinutesPerDay: prefs.flipMinutesPerDay - 30 })}
            onInc={() => set({ flipMinutesPerDay: prefs.flipMinutesPerDay + 30 })}
          />
          <TimeStepper label="Target sleep start (adjustable default)" value={prefs.normalSleepStart} onChange={(v) => set({ normalSleepStart: v })} />
        </>
      )}

      <Section>Weekend tasks</Section>
      <TasksPanel />

      <Notice>Suggested schedule. Planning tool, not medical advice.</Notice>
    </Screen>
  );
}
