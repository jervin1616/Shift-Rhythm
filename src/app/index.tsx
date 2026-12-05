import { StyleSheet, Text, useColorScheme, View } from 'react-native';

// Placeholder home screen. Real screens arrive in Phase 4 and 5.
export default function Index() {
  const dark = useColorScheme() === 'dark';
  return (
    <View style={[styles.container, { backgroundColor: dark ? '#0B0F1A' : '#FFFFFF' }]}>
      <Text style={[styles.title, { color: dark ? '#F2F4F8' : '#101828' }]}>turnaround</Text>
      <Text style={[styles.sub, { color: dark ? '#A9B1C3' : '#475467' }]}>
        Scaffold is running. Planning tool, not medical advice.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 36, fontWeight: '700' },
  sub: { fontSize: 18, marginTop: 12, textAlign: 'center' },
});
