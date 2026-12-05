import { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { TASKS, formatDuration, starterTasks, suggestAll, toLocalDate } from '../engine';
import type { Task } from '../engine';
import { formatDateShort, formatTime } from '../format/plan';
import { useApp } from '../state/AppProvider';
import { useColors } from '../theme/colors';
import { Body, Button, Card, Stepper } from './ui';

const when = (d: Date) => `${formatDateShort(toLocalDate(d))}, ${formatTime(d)}`;

export function TasksPanel() {
  const { appState, updateAppState } = useApp();
  const c = useColors();
  const [now] = useState(() => new Date());
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState<number>(TASKS.defaultDurationMin);

  const input = useMemo(() => (appState ? { pattern: appState.pattern, prefs: appState.prefs } : null), [appState]);
  if (!appState || !input) return null;
  const tasks = appState.tasks;
  const save = (next: Task[]) => updateAppState({ tasks: next });
  const patch = (id: string, change: Partial<Task>) => save(tasks.map((t) => (t.id === id ? { ...t, ...change } : t)));

  const add = () => {
    const name = title.trim();
    if (!name) return;
    void save([
      ...tasks,
      { id: `t-${Date.now()}-${Math.floor(Math.random() * 1e6)}`, title: name, durationMin: duration, done: false, scheduledAt: null, skipCount: 0 },
    ]);
    setTitle('');
  };

  const suggestions = suggestAll(input, tasks, now);
  const open = tasks.filter((t) => !t.done);
  const done = tasks.filter((t) => t.done);

  return (
    <View style={{ gap: 12 }}>
      <Body muted>
        Add what you want to get done. The coach suggests a time on a day off when you are awake, never over sleep or work. You choose.
      </Body>

      {tasks.length === 0 ? (
        <Button kind="secondary" label="Add starter tasks" hint="Five common weekend tasks you can edit or remove" onPress={() => void save(starterTasks())} />
      ) : null}

      {open.map((t) => {
        const suggested = t.scheduledAt ? null : suggestions[t.id] ?? null;
        const len = t.durationMin ? formatDuration(t.durationMin) : 'no set length';
        return (
          <Card key={t.id} label={`${t.title}, ${len}. ${t.scheduledAt ? `Planned ${when(new Date(t.scheduledAt))}` : suggested ? `Suggested ${when(suggested)}` : 'No time found'}`}>
            <Text style={[styles.title, { color: c.text }]}>{t.title}</Text>
            <Text style={[styles.sub, { color: c.muted }]}>{len}</Text>
            {t.scheduledAt ? (
              <>
                <Text style={[styles.when, { color: c.text }]}>Planned: {when(new Date(t.scheduledAt))}</Text>
                <Button label="Done" onPress={() => void patch(t.id, { done: true })} />
                <Button kind="secondary" label="Unschedule" onPress={() => void patch(t.id, { scheduledAt: null })} />
              </>
            ) : suggested ? (
              <>
                <Text style={[styles.when, { color: c.text }]}>Suggested: {when(suggested)}</Text>
                <Button label="Use this time" onPress={() => void patch(t.id, { scheduledAt: suggested.toISOString() })} />
                <Button kind="secondary" label="Another time" onPress={() => void patch(t.id, { skipCount: t.skipCount + 1 })} />
                <Button kind="secondary" label="Mark done" onPress={() => void patch(t.id, { done: true })} />
              </>
            ) : (
              <Text style={[styles.sub, { color: c.muted }]}>No free time found in the next two weeks.</Text>
            )}
            <Button kind="secondary" label="Remove" onPress={() => void save(tasks.filter((x) => x.id !== t.id))} />
          </Card>
        );
      })}

      {done.length ? (
        <Body muted>Done: {done.map((t) => t.title).join(', ')}</Body>
      ) : null}
      {done.length ? <Button kind="secondary" label="Clear done tasks" onPress={() => void save(tasks.filter((t) => !t.done))} /> : null}

      <Card>
        <Text style={[styles.title, { color: c.text }]}>Add a task</Text>
        <TextInput
          accessibilityLabel="Task name"
          value={title}
          onChangeText={setTitle}
          placeholder="For example: pick up prescription"
          placeholderTextColor={c.muted}
          style={[styles.input, { color: c.text, borderColor: c.border, backgroundColor: c.bg }]}
          onSubmitEditing={add}
          returnKeyType="done"
        />
        <Stepper
          label="Length"
          valueText={formatDuration(duration)}
          decDisabled={duration <= 15}
          onDec={() => setDuration(duration - 15)}
          onInc={() => setDuration(duration + 15)}
        />
        <Button label="Add task" disabled={!title.trim()} onPress={add} />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '800' },
  sub: { fontSize: 16 },
  when: { fontSize: 18, fontWeight: '700' },
  input: { minHeight: 52, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 18 },
});
