import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import type { ComponentProps } from 'react';

import { useApp } from '../../state/AppProvider';
import { useColors } from '../../theme/colors';

type Icon = ComponentProps<typeof Ionicons>['name'];

const TABS: { name: string; title: string; on: Icon; off: Icon }[] = [
  { name: 'now', title: 'Now', on: 'flash', off: 'flash-outline' },
  { name: 'today', title: 'Day', on: 'today', off: 'today-outline' },
  { name: 'week', title: 'Week', on: 'calendar', off: 'calendar-outline' },
  { name: 'flip', title: 'Days off', on: 'moon', off: 'moon-outline' },
  { name: 'settings', title: 'Settings', on: 'settings', off: 'settings-outline' },
];

export default function TabsLayout() {
  const { loading, appState } = useApp();
  const c = useColors();
  if (!loading && !appState) return <Redirect href="/onboarding" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.tabBar, borderTopColor: c.border, height: 68, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarLabel: t.title,
            tabBarAccessibilityLabel: t.title,
            tabBarIcon: ({ focused, color }) => <Ionicons name={focused ? t.on : t.off} size={24} color={String(color)} />,
          }}
        />
      ))}
    </Tabs>
  );
}
