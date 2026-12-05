import { Redirect, Tabs } from 'expo-router';
import { Text } from 'react-native';
import type { ColorValue } from 'react-native';

import { useApp } from '../../state/AppProvider';
import { useColors } from '../../theme/colors';

function TabLabel({ label, focused, color }: { label: string; focused: boolean; color: ColorValue }) {
  return <Text style={{ color, fontSize: 14, fontWeight: focused ? '800' : '600', marginBottom: 6 }}>{label}</Text>;
}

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
        tabBarStyle: { backgroundColor: c.bg, borderTopColor: c.border, height: 64 },
        tabBarIconStyle: { display: 'none' },
      }}
    >
      <Tabs.Screen name="now" options={{ title: 'Now', tabBarLabel: (p) => <TabLabel label="Now" {...p} /> }} />
      <Tabs.Screen name="today" options={{ title: 'Day', tabBarLabel: (p) => <TabLabel label="Day" {...p} /> }} />
      <Tabs.Screen name="week" options={{ title: 'Week', tabBarLabel: (p) => <TabLabel label="Week" {...p} /> }} />
      <Tabs.Screen name="flip" options={{ title: 'Days off', tabBarLabel: (p) => <TabLabel label="Days off" {...p} /> }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarLabel: (p) => <TabLabel label="Settings" {...p} /> }} />
    </Tabs>
  );
}
