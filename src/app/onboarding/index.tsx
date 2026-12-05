import { useRouter } from 'expo-router';

import { Body, Button, Notice, Screen, Title } from '../../components/ui';
import { useApp } from '../../state/AppProvider';

export default function Welcome() {
  const router = useRouter();
  const { loadError } = useApp();
  return (
    <Screen footer={<Button label="Get started" onPress={() => router.push('/onboarding/pattern')} />}>
      <Title>Plan your day around your shifts</Title>
      <Body>
        Tell us your shift pattern, commute and sleep length. We build a daily timeline: when to
        sleep, a last-caffeine time, meal timing, and a gradual plan for your days off.
      </Body>
      <Body>Everything stays on this phone. No account needed.</Body>
      <Notice>Planning tool, not medical advice. It only suggests times for you to adjust.</Notice>
      {loadError ? <Body muted>{loadError}</Body> : null}
    </Screen>
  );
}
