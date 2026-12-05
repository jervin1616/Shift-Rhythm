import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { TASKS, formatDuration, starterTasks, suggestAll, toLocalDate } from '../engine';
import type { Task } from '../engine';
import { formatDateShort, formatTime } from '../format/plan';
import { useApp } from '../state/AppProvider';
import { useColors } from '../theme/colors';
import { Body, Button, Card, Chip, IconBadge } from './ui';

const when = (d: Date) => `${formatDateShort(toLocalDate(d))} · ${formatTime(d)}`;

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
      <Card>
        <View style={styles.row}>
          <IconBadge name="add" />
          <TextInput
            accessibilityLabel="Task name"
            value={title}
            onChangeText={setTitle}
            placeholder="What do you need to do?"
            placeholderTextColor={c.muted}
            style={[styles.input, { color: c.text, backgroundColor: c.surface2 }]}
            onSubmitEditing={add}
            returnKeyType="done"
          />
        </View>
        {title.trim() ? (
          <>
            <Text style={[styles.small, { color: c.muted }]}>How long?</Text>
            <View style={styles.chips}>
              {[...TASKS.durationChoicesMin, 180].map((m) => (
                <Pressable
                  key={m}
                  accessibilityRole="radio"
                  accessibilityLabel={`Length ${formatDuration(m)}`}
                  aria-checked={duration === m}
                  onPress={() => setDuration(m)}
                  style={[styles.pick, { backgroundColor: duration === m ? c.primary : c.surface2 }]}
                >
                  <Text style={[styles.pickText, { color: duration === m ? c.onPrimary : c.text }]}>{formatDuration(m)}</Text>
                </Pressable>
              ))}
            </View>
            <Button label="Add task" onPress={add} />
          </>
        ) : null}
      </Card>

      {tasks.length === 0 ? (
        <Card>
          <Body muted>Add what you want to get done. The coach suggests a time on a day off when you are awake, never over sleep or work. You choose.</Body>
          <Button kind="secondary" label="Add starter tasks" icon="list" hint="Five common weekend tasks you can edit or remove" onPress={() => void save(starterTasks())} />
        </Card>
      ) : null}

      {open.map((t) => {
        const suggested = t.scheduledAt ? null : suggestions[t.id] ?? null;
        const len = t.durationMin ? formatDuration(t.durationMin) : 'No set length';
        return (
          <Card key={t.id} label={`${t.title}, ${len}. ${t.scheduledAt ? `Planned ${when(new Date(t.scheduledAt))}` : suggested ? `Suggested ${when(suggested)}` : 'No time found'}`}>
            <View style={styles.row}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={`Mark ${t.title} done`}
                aria-checked={false}
                onPress={() => void patch(t.id, { done: true })}
                hitSlop={8}
              >
                <Ionicons name="ellipse-outline" size={30} color={c.muted} />
              </Pressable>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={[styles.title, { color: c.text }]}>{t.title}</Text>
                <Chip label={len} icon="time-outline" />
              </View>
            </View>
            {t.scheduledAt ? (
              <>
                <View style={styles.whenRow}>
                  <Ionicons name="calendar" size={18} color={c.success} />
                  <Text style={[styles.when, { color: c.text }]}>Planned: {when(new Date(t.scheduledAt))}</Text>
                </View>
                <View style={styles.actions}>
                  <Button kind="secondary" label="Unschedule" onPress={() => void patch(t.id, { scheduledAt: null })} />
                  <Button kind="quiet" label="Remove" onPress={() => void save(tasks.filter((x) => x.id !== t.id))} />
                </View>
              </>
            ) : suggested ? (
              <>
                <View style={styles.whenRow}>
                  <Ionicons name="sparkles" size={18} color={c.primary} />
                  <Text style={[styles.when, { color: c.text }]}>Suggested: {when(suggested)}</Text>
                </View>
                <View style={styles.actions}>
                  <View style={{ flex: 1 }}><Button label="Use this time" onPress={() => void patch(t.id, { scheduledAt: suggested.toISOString() })} /></View>
                  <View style={{ flex: 1 }}><Button kind="secondary" label="Another time" onPress={() => void patch(t.id, { skipCount: t.skipCount + 1 })} /></View>
                </View>
                <Button kind="quiet" label="Remove" onPress={() => void save(tasks.filter((x) => x.id !== t.id))} />
              </>
            ) : (
              <>
                <Text style={[styles.small, { color: c.muted }]}>No free time found in the next two weeks.</Text>
                <Button kind="quiet" label="Remove" onPress={() => void save(tasks.filter((x) => x.id !== t.id))} />
              </>
            )}
          </Card>
        );
      })}

      {done.length ? (
        <Card>
          <Text style={[styles.small, { color: c.muted }]}>Done ({done.length})</Text>
          {done.map((t) => (
            <View key={t.id} style={styles.row}>
              <Ionicons name="checkmark-circle" size={24} color={c.success} />
              <Text style={[styles.doneText, { color: c.muted }]}>{t.title}</Text>
            </View>
          ))}
          <Button kind="quiet" label="Clear done tasks" onPress={() => void save(tasks.filter((t) => !t.done))} />
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  input: { flex: 1, minWidth: 0, minHeight: 48, borderRadius: 24, paddingHorizontal: 16, fontSize: 17 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pick: { minHeight: 44, borderRadius: 22, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  pickText: { fontSize: 16, fontWeight: '700' },
  title: { fontSize: 19, fontWeight: '800' },
  small: { fontSize: 15, fontWeight: '600' },
  whenRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  when: { fontSize: 17, fontWeight: '700', flex: 1 },
  actions: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  doneText: { fontSize: 17, textDecorationLine: 'line-through' },
});
