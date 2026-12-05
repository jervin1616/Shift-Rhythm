import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { EventKind, LocalDate, PlanEvent } from '../engine';
import { hourLabel, layoutDay } from '../format/dayLayout';
import { useColors, useKindColors } from '../theme/colors';

export const HOUR_HEIGHT = 64;
const GUTTER = 64;
const LANE_LEFT = GUTTER + 8;

/**
 * Calendar-style day view. Hour rows on the left; range blocks (sleep, shift)
 * sized by duration in a left lane; small markers (meals, caffeine, wind-down)
 * in a right lane so they never cover a block's title.
 */
export function DayTimeline({
  events, date, nowMinutes,
}: {
  events: PlanEvent[];
  date: LocalDate;
  /** Wall-clock minutes now. Pass null when not viewing today. */
  nowMinutes: number | null;
}) {
  const c = useColors();
  const kinds = useKindColors();
  const items = layoutDay(events, date, HOUR_HEIGHT);

  // Measure the width once so both lanes use exact pixel sizes on every platform.
  const [width, setWidth] = useState(358);
  const lane = Math.max(200, width - LANE_LEFT);
  const blockW = Math.floor(lane * 0.57);
  const markerLeft = LANE_LEFT + blockW + 6;
  const markerW = lane - blockW - 6;

  return (
    <View
      style={{ height: 24 * HOUR_HEIGHT + 8 }}
      accessibilityLabel="Day timeline"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {Array.from({ length: 24 }, (_, h) => (
        <View
          key={h}
          style={[styles.hourRow, { top: h * HOUR_HEIGHT }]}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          <Text style={[styles.hourText, { color: c.muted }]}>{hourLabel(h)}</Text>
          <View style={[styles.hourLine, { backgroundColor: c.border }]} />
        </View>
      ))}

      {items
        .filter((it) => !it.point)
        .map((it) => {
          const k = kinds[it.kind as keyof typeof kinds];
          const tail = it.timeText.split(' to ')[1];
          return (
            <View
              key={it.key}
              accessible
              accessibilityLabel={`${it.label}, ${it.timeText}${it.continuesFromPrev ? ', started yesterday' : ''}${it.continuesNext ? ', continues tomorrow' : ''}`}
              style={[
                styles.block,
                {
                  top: it.top,
                  height: it.height,
                  left: LANE_LEFT,
                  width: blockW,
                  backgroundColor: k.bg,
                  justifyContent: it.height > 120 ? 'center' : 'flex-start',
                },
              ]}
            >
              <Text style={[styles.blockTitle, { color: k.fg }]}>{it.label}</Text>
              <Text style={[styles.blockTime, { color: k.fg }]}>
                {it.continuesFromPrev ? '↑ ' : ''}
                {it.shortText}
                {it.continuesNext ? ' ↓' : ''}
              </Text>
              {it.height > 240 && tail ? (
                <Text style={[styles.blockTail, { color: k.fg }]}>{it.label} ends {tail}</Text>
              ) : null}
            </View>
          );
        })}

      {items
        .filter((it) => it.point)
        .map((it) => (
          <PointMarker
            key={it.key}
            label={it.label}
            timeText={it.timeText}
            top={it.top}
            kind={it.kind}
            left={markerLeft}
            width={markerW}
          />
        ))}

      {nowMinutes !== null ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.nowLine, { top: (nowMinutes / 60) * HOUR_HEIGHT, backgroundColor: c.danger, left: GUTTER }]}
        />
      ) : null}
    </View>
  );
}

function PointMarker({
  label, timeText, top, kind, left, width,
}: {
  label: string; timeText: string; top: number; kind: EventKind; left: number; width: number;
}) {
  const kinds = useKindColors();
  const k = kinds[kind as keyof typeof kinds];
  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${timeText}`}
      style={[styles.marker, { top, left, width, backgroundColor: k.bg }]}
    >
      <Text style={[styles.markerText, { color: k.fg }]}>{label}</Text>
      <Text style={[styles.markerTime, { color: k.fg }]}>{timeText}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hourRow: { position: 'absolute', left: 0, right: 0, height: HOUR_HEIGHT, flexDirection: 'row' },
  hourText: { width: GUTTER - 8, fontSize: 14, marginTop: -9 },
  hourLine: { flex: 1, height: StyleSheet.hairlineWidth, marginLeft: 8 },
  block: { position: 'absolute', borderRadius: 10, padding: 8, overflow: 'hidden' },
  blockTitle: { fontSize: 18, fontWeight: '800' },
  blockTime: { fontSize: 15, fontWeight: '600' },
  blockTail: { position: 'absolute', left: 8, right: 8, bottom: 8, fontSize: 15, fontWeight: '700' },
  marker: { position: 'absolute', minHeight: 46, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, justifyContent: 'center', zIndex: 3 },
  markerText: { fontSize: 15, fontWeight: '800' },
  markerTime: { fontSize: 14, fontWeight: '600' },
  nowLine: { position: 'absolute', right: 0, height: 2, zIndex: 5 },
});
