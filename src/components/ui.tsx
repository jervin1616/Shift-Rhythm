import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { TextStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { addClockMinutes, formatClock12 } from '../engine';
import { useColors } from '../theme/colors';

export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const c = useColors();
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: c.bg }]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      {footer ? <View style={[styles.footer, { borderColor: c.border }]}>{footer}</View> : null}
    </SafeAreaView>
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
  label, onPress, kind = 'primary', disabled, hint,
}: {
  label: string; onPress: () => void; kind?: 'primary' | 'secondary'; disabled?: boolean; hint?: string;
}) {
  const c = useColors();
  const primary = kind === 'primary';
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
        {
          backgroundColor: primary ? c.primary : c.surface,
          borderColor: primary ? c.primary : c.border,
          opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
        },
      ]}
    >
      <Text style={[styles.buttonText, { color: primary ? c.onPrimary : c.text }]}>{label}</Text>
    </Pressable>
  );
}

/** Big tappable row used for single choices and on/off toggles. */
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
        { borderColor: selected ? c.primary : c.border, backgroundColor: selected ? c.surface : c.bg },
      ]}
    >
      <Text style={[styles.choiceTitle, { color: c.text }]}>{selected ? '✓  ' : ''}{label}</Text>
      {detail ? <Text style={[styles.choiceDetail, { color: c.muted }]}>{detail}</Text> : null}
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
      style={[styles.small, { backgroundColor: c.surface, borderColor: c.border, opacity: disabled ? 0.4 : 1 }]}
    >
      <Text style={[styles.smallText, { color: c.text }]}>{label}</Text>
    </Pressable>
  );
}

/** Value with minus and plus buttons. */
export function Stepper({
  label, valueText, onDec, onInc, decDisabled, incDisabled,
}: {
  label: string; valueText: string; onDec: () => void; onInc: () => void; decDisabled?: boolean; incDisabled?: boolean;
}) {
  const c = useColors();
  return (
    <View style={styles.group}>
      <Label>{label}</Label>
      <View style={styles.row}>
        <SmallButton label={'−'} spoken={`Decrease ${label}`} onPress={onDec} disabled={decDisabled} />
        <Text accessibilityLabel={`${label}: ${valueText}`} style={[styles.value, { color: c.text }]}>{valueText}</Text>
        <SmallButton label="+" spoken={`Increase ${label}`} onPress={onInc} disabled={incDisabled} />
      </View>
    </View>
  );
}

/** Clock value with hour and quarter-hour buttons. */
export function TimeStepper({ label, value, onChange }: { label: string; value: string; onChange: (hhmm: string) => void }) {
  const c = useColors();
  return (
    <View style={styles.group}>
      <Label>{label}</Label>
      <Text accessibilityLabel={`${label}: ${formatClock12(value)}`} style={[styles.value, styles.timeValue, { color: c.text }]}>
        {formatClock12(value)}
      </Text>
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
  return (
    <View
      accessible={!!label}
      accessibilityLabel={label}
      style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}
    >
      {children}
    </View>
  );
}

/** On or off row. */
export function Toggle({ label, value, onChange, detail }: { label: string; value: boolean; onChange: (v: boolean) => void; detail?: string }) {
  return <Choice role="checkbox" label={`${label}: ${value ? 'on' : 'off'}`} detail={detail} selected={value} onPress={() => onChange(!value)} />;
}

/** 1 to 5 buttons. */
export function Rating({ label, value, onChange, low, high }: { label: string; value: number | null; onChange: (n: number) => void; low: string; high: string }) {
  const c = useColors();
  return (
    <View style={styles.group}>
      <Label>{label}</Label>
      <View style={styles.row}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            accessibilityRole="radio"
            accessibilityLabel={`${label} ${n} of 5`}
            aria-checked={value === n}
            onPress={() => onChange(n)}
            style={[styles.rate, { borderColor: value === n ? c.primary : c.border, backgroundColor: value === n ? c.primary : c.bg }]}
          >
            <Text style={[styles.rateText, { color: value === n ? c.onPrimary : c.text }]}>{n}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.row}>
        <Text style={[styles.rateHint, { color: c.muted }]}>{low}</Text>
        <Text style={[styles.rateHint, { color: c.muted, textAlign: 'right' }]}>{high}</Text>
      </View>
    </View>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  const c = useColors();
  return (
    <View style={[styles.notice, { backgroundColor: c.surface, borderColor: c.border }]}>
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
  content: { padding: 20, gap: 16, paddingBottom: 32 },
  footer: { padding: 16, gap: 10, borderTopWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 30, fontWeight: '700' },
  body: { fontSize: 18, lineHeight: 26 },
  label: { fontSize: 18, fontWeight: '600' },
  button: { minHeight: 56, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  buttonText: { fontSize: 19, fontWeight: '700' },
  choice: { minHeight: 64, borderRadius: 14, borderWidth: 2, padding: 14, gap: 4, justifyContent: 'center' },
  choiceTitle: { fontSize: 19, fontWeight: '600' },
  choiceDetail: { fontSize: 16 },
  group: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  small: { minHeight: 52, minWidth: 64, flexGrow: 1, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  smallText: { fontSize: 18, fontWeight: '700' },
  value: { fontSize: 22, fontWeight: '700', minWidth: 120, textAlign: 'center', flexGrow: 2 },
  timeValue: { textAlign: 'left' },
  section: { fontSize: 22, fontWeight: '800', marginTop: 8 },
  card: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 8 },
  rate: { flex: 1, minHeight: 56, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  rateText: { fontSize: 22, fontWeight: '800' },
  rateHint: { flex: 1, fontSize: 14 },
  notice: { borderRadius: 12, borderWidth: 1, padding: 14 },
  noticeText: { fontSize: 16, lineHeight: 23 },
});
