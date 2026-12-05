import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { ReminderSync } from '../notifications/ReminderSync';
import { AppProvider } from '../state/AppProvider';

export default function RootLayout() {
  return (
    <AppProvider>
      <StatusBar style="auto" />
      <ReminderSync />
      <Stack screenOptions={{ headerShown: false }} />
    </AppProvider>
  );
}
