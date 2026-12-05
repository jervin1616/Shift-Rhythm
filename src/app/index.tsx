import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useApp } from '../state/AppProvider';
import { useColors } from '../theme/colors';

// Gate: decides between onboarding and the main tabs.
export default function Gate() {
  const { loading, appState } = useApp();
  const c = useColors();
  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }}>
        <ActivityIndicator accessibilityLabel="Loading" size="large" color={c.primary} />
      </View>
    );
  }
  return <Redirect href={appState ? '/today' : '/onboarding'} />;
}
