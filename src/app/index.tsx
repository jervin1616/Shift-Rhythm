import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { Body, Button, Notice, Screen, Title } from '../components/ui';
import { PlanPreview } from '../components/PlanPreview';
import { useApp } from '../state/AppProvider';
import { useColors } from '../theme/colors';

// Temporary home. The real Today and Week screens replace this in Phase 5.
export default function Home() {
  const { loading, appState, loadError, resetAppState } = useApp();
  const c = useColors();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }}>
        <ActivityIndicator accessibilityLabel="Loading" size="large" color={c.primary} />
      </View>
    );
  }
  if (!appState) return <Redirect href="/onboarding" />;

  return (
    <Screen
      footer={<Button kind="secondary" label="Redo setup" hint="Clears your saved schedule" onPress={() => void resetAppState()} />}
    >
      <Title>Your plan</Title>
      {loadError ? <Body muted>{loadError}</Body> : null}
      <Body muted>Temporary view. The Today and Week screens come next.</Body>
      <PlanPreview input={{ pattern: appState.pattern, prefs: appState.prefs }} days={7} />
      <Notice>Planning tool, not medical advice.</Notice>
    </Screen>
  );
}
