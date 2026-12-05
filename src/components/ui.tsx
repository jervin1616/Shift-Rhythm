import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import type { TextStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { addClockMinutes, formatClock12 } from '../engine';
import { useColors, useIsDark } from '../theme/colors';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const c = useColors();
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: c.bg }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {footer ? <View style={[styles.footer, { borderColor: c.border, backgroundColor: c.surface }]}>{footer}</View> : null}
    </SafeAreaView>
  );
}

/** Page for a tab: top bar plus a scrolling feed of cards. */
export function TabScreen({ title, chip, children }: { title: string; chip?: string; children: ReactNode }) {
  const c = useColors();
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: c.bg }]} edges={['top']}>
      <AppHeader title={title} chip={chip} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Top bar for tab screens: title on the left, optional chip on the right. */
export function AppHeader({ title, chip }: { title: string; chip?: string }) {
  const c = useColors();
  return (
    <View style={[styles.header, { backgroundColor: c.surface, borderColor: c.border }]}>
      <Text accessibilityRole="header" style={[styles.brand, { color: c.primary }]}>{title}</Text>
      {chip ? (
        <View style={[styles.chipPill, { backgroundColor: c.surface2 }]}>
          <Text style={[styles.chipText, { color: c.muted }]}>{chip}</Text>
        </View>
      ) : null}
    </View>
  );
}

export function Title({ children }: { children: ReactNode }) {
  const c = useColors();
  return <Text accessibilityRole="header" style={[styles.title, { color: c.text }]}>{children}</Text>;
}

export function Body({ children, muted, style }: { children: ReactNode; muted?: boolean; style?: TextStyle }) {
  const c = useColors();
  return <Text style={[styles.body, { color: muted ? c.muted : c.text }, style]}>{children}</Text>;
}

export function Label({ children }: { children: ReactNode }) {
  const c = useColors();
  return <Text style={[styles.label, { color: c.text }]}>{children}</Text>;
}

export function Button({
  label, onPress, kind = 'primary', disabled, hint, icon,
}: {
  label: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'quiet'; disabled?: boolean; hint?: string; icon?: IconName;
}) {
  const c = useColors();
  const primary = kind === 'primary';
  const quiet = kind === 'quiet';
  const fg = primary ? c.onPrimary : quiet ? c.primary : c.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      aria-disabled={!!disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        quiet && styles.buttonQuiet,
        {
          backgroundColor: primary ? c.primary : quiet ? 'transparent' : c.surface2,
          borderColor: primary ? c.primary : quiet ? 'transparent' : c.surface2,
          opacity: disabled ? 0.4 : pressed ? 0.75 : 1,
        },
      ]}
    >
      {icon ? <Ionicons name={icon} size={20} color={fg} /> : null}
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/** Round icon used at the left of feed cards. */
export function IconBadge({ name, tint }: { name: IconName; tint?: string }) {
  const c = useColors();
  const dark = useIsDark();
  const color = tint ?? c.primary;
  return (
    <View style={[styles.badge, { backgroundColor: dark ? c.surface2 : `${color}1F` }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Ionicons name={name} size={22} color={color} />
    </View>
  );
}

/** Small label pill, such as a task length. */
export function Chip({ label, icon }: { label: string; icon?: IconName }) {
  const c = useColors();
  return (
    <View style={[styles.chip, { backgroundColor: c.surface2 }]}>
      {icon ? <Ionicons name={icon} size={14} color={c.muted} /> : null}
      <Text style={[styles.chipText, { color: c.muted }]}>{label}</Text>
    </View>
  );
}

/** Big tappable row used for single choices. */
export function Choice({
  label, selected, onPress, detail, role = 'radio',
}: {
  label: string; selected: boolean; onPress: () => void; detail?: string; role?: 'radio' | 'checkbox';
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={detail ? `${label}. ${detail}` : label}
      aria-checked={selected}
      onPress={onPress}
      style={[
        styles.choice,
        { borderColor: selected ? c.primary : c.border, backgroundColor: c.surface },
      ]}
    >
      <View style={styles.choiceRow}>
        <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={22} color={selected ? c.primary : c.muted} />
        <Text style={[styles.choiceTitle, { color: c.text }]}>{label}</Text>
      </View>
      {detail ? <Text style={[styles.choiceDetail, { color: c.muted }]}>{detail}</Text> : null}
    </Pressable>
  );
}

/** Two to four options in one pill-shaped control. */
export function Segmented<T extends string>({
  label, options, value, onChange,
}: {
  label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void;
}) {
  const c = useColors();
  return (
    <View style={styles.group} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <View style={[styles.segment, { backgroundColor: c.surface2 }]}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="radio"
              accessibilityLabel={`${label}: ${o.label}`}
              aria-checked={on}
              onPress={() => onChange(o.value)}
              style={[styles.segmentItem, on && { backgroundColor: c.primary }]}
            >
              <Text style={[styles.segmentText, { color: on ? c.onPrimary : c.muted, fontWeight: on ? '800' : '600' }]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function RoundButton({ icon, spoken, onPress, disabled }: { icon: IconName; spoken: string; onPress: () => void; disabled?: boolean }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      aria-disabled={!!disabled}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={[styles.round, { backgroundColor: c.surface2, opacity: disabled ? 0.35 : 1 }]}
    >
      <Ionicons name={icon} size={22} color={c.text} />
    </Pressable>
  );
}

function SmallButton({ label, spoken, onPress, disabled }: { label: string; spoken: string; onPress: () => void; disabled?: boolean }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      aria-disabled={!!disabled}
      disabled={disabled}
      onPress={onPress}
      style={[styles.small, { backgroundColor: c.surface2, opacity: disabled ? 0.4 : 1 }]}
    >
      <Text style={[styles.smallText, { color: c.text }]}>{label}</Text>
    </Pressable>
  );
}

/** Label on the left, value with minus and plus on the right. */
export function Stepper({
  label, valueText, onDec, onInc, decDisabled, incDisabled,
}: {
  label: string; valueText: string; onDec: () => void; onInc: () => void; decDisabled?: boolean; incDisabled?: boolean;
}) {
  const c = useColors();
  return (
    <View style={styles.stepRow}>
      <Text style={[styles.stepLabel, { color: c.text }]}>{label}</Text>
      <View style={styles.stepControls}>
        <RoundButton icon="remove" spoken={`Decrease ${label}`} onPress={onDec} disabled={decDisabled} />
        <Text accessibilityLabel={`${label}: ${valueText}`} style={[styles.stepValue, { color: c.text }]}>{valueText}</Text>
        <RoundButton icon="add" spoken={`Increase ${label}`} onPress={onInc} disabled={incDisabled} />
      </View>
    </View>
  );
}

/** Clock value with hour and quarter-hour buttons. */
export function TimeStepper({ label, value, onChange }: { label: string; value: string; onChange: (hhmm: string) => void }) {
  const c = useColors();
  return (
    <View style={styles.group}>
      <View style={styles.timeHead}>
        <Text style={[styles.stepLabel, { color: c.text }]}>{label}</Text>
        <Text accessibilityLabel={`${label}: ${formatClock12(value)}`} style={[styles.timeValue, { color: c.text }]}>
          {formatClock12(value)}
        </Text>
      </View>
      <View style={styles.row}>
        <SmallButton label={'−1h'} spoken={`${label} one hour earlier`} onPress={() => onChange(addClockMinutes(value, -60))} />
        <SmallButton label={'−15m'} spoken={`${label} 15 minutes earlier`} onPress={() => onChange(addClockMinutes(value, -15))} />
        <SmallButton label="+15m" spoken={`${label} 15 minutes later`} onPress={() => onChange(addClockMinutes(value, 15))} />
        <SmallButton label="+1h" spoken={`${label} one hour later`} onPress={() => onChange(addClockMinutes(value, 60))} />
      </View>
    </View>
  );
}

export function Section({ children }: { children: ReactNode }) {
  const c = useColors();
  return <Text accessibilityRole="header" style={[styles.section, { color: c.text }]}>{children}</Text>;
}

export function Card({ children, label }: { children: ReactNode; label?: string }) {
  const c = useColors();
  const dark = useIsDark();
  return (
    <View
      accessible={!!label}
      accessibilityLabel={label}
      style={[
        styles.card,
        { backgroundColor: c.surface, borderColor: dark ? c.border : 'transparent', shadowColor: c.shadow, shadowOpacity: dark ? 0 : 0.08 },
      ]}
    >
      {children}
    </View>
  );
}

/** Card whose rows are separated by thin lines. */
export function Group({ children }: { children: ReactNode }) {
  const c = useColors();
  const items = Array.isArray(children) ? children.filter(Boolean) : [children];
  return (
    <Card>
      {items.map((child, i) => (
        <View key={i} style={i > 0 ? [styles.divided, { borderColor: c.border }] : undefined}>
          {child}
        </View>
      ))}
    </Card>
  );
}

/** On or off row with a switch. */
export function Toggle({ label, value, onChange, detail }: { label: string; value: boolean; onChange: (v: boolean) => void; detail?: string }) {
  const c = useColors();
  return (
    <View style={styles.stepRow}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.stepLabel, { color: c.text }]}>{label}</Text>
        {detail ? <Text style={[styles.choiceDetail, { color: c.muted }]}>{detail}</Text> : null}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: c.surface2, true: c.primary }}
        thumbColor="#FFFFFF"
        ios_backgroundColor={c.surface2}
      />
    </View>
  );
}

/** 1 to 5 buttons. */
export function Rating({ label, value, onChange, low, high }: { label: string; value: number | null; onChange: (n: number) => void; low: string; high: string }) {
  const c = useColors();
  return (
    <Card>
      <Label>{label}</Label>
      <View style={styles.row}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            accessibilityRole="radio"
            accessibilityLabel={`${label} ${n} of 5`}
            aria-checked={value === n}
            onPress={() => onChange(n)}
            style={[styles.rate, { borderColor: value === n ? c.primary : c.border, backgroundColor: value === n ? c.primary : c.surface2 }]}
          >
            <Text style={[styles.rateText, { color: value === n ? c.onPrimary : c.text }]}>{n}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.row}>
        <Text style={[styles.rateHint, { color: c.muted }]}>{low}</Text>
        <Text style={[styles.rateHint, { color: c.muted, textAlign: 'right' }]}>{high}</Text>
      </View>
    </Card>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  const c = useColors();
  return (
    <View style={[styles.notice, { backgroundColor: c.surface2 }]}>
      <Ionicons name="information-circle-outline" size={20} color={c.muted} />
      <Text style={[styles.noticeText, { color: c.text }]}>{children}</Text>
    </View>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  const c = useColors();
  return <Text accessibilityRole="alert" style={[styles.body, { color: c.danger }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  footer: { padding: 16, gap: 10, borderTopWidth: StyleSheet.hairlineWidth },
  header: { paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth },
  brand: { fontSize: 26, fontWeight: '900' },
  chipPill: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  chipText: { fontSize: 14, fontWeight: '700' },
  title: { fontSize: 30, fontWeight: '800' },
  body: { fontSize: 18, lineHeight: 26 },
  label: { fontSize: 18, fontWeight: '700' },
  button: { minHeight: 52, borderRadius: 26, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, flexDirection: 'row', gap: 8 },
  buttonQuiet: { minHeight: 44, paddingHorizontal: 8 },
  buttonText: { fontSize: 18, fontWeight: '700' },
  badge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  choice: { minHeight: 64, borderRadius: 16, borderWidth: 2, padding: 14, gap: 4, justifyContent: 'center' },
  choiceRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  choiceTitle: { fontSize: 18, fontWeight: '700', flex: 1 },
  choiceDetail: { fontSize: 15, lineHeight: 21 },
  group: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  segment: { flexDirection: 'row', borderRadius: 14, padding: 4, gap: 4 },
  segmentItem: { flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontSize: 16 },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  small: { minHeight: 48, minWidth: 56, flexGrow: 1, borderRadius: 24, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  smallText: { fontSize: 17, fontWeight: '700' },
  stepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 52 },
  stepLabel: { fontSize: 17, fontWeight: '600', flex: 1 },
  stepControls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepValue: { fontSize: 18, fontWeight: '800', minWidth: 78, textAlign: 'center' },
  timeHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  timeValue: { fontSize: 20, fontWeight: '800' },
  section: { fontSize: 22, fontWeight: '800', marginTop: 8 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 10, shadowOffset: { width: 0, height: 1 }, shadowRadius: 4, elevation: 1 },
  divided: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 10, paddingTop: 10 },
  rate: { flex: 1, minHeight: 56, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  rateText: { fontSize: 22, fontWeight: '800' },
  rateHint: { flex: 1, fontSize: 14 },
  notice: { borderRadius: 14, padding: 14, flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  noticeText: { fontSize: 15, lineHeight: 22, flex: 1 },
});
