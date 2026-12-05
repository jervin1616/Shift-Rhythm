import { useRouter } from 'expo-router';

import { Body, Button, Notice, Screen, Stepper, Title } from '../../components/ui';
import { formatDuration } from '../../engine';
import { useApp } from '../../state/AppProvider';

export default function Basics() {
  const router = useRouter();
  const { draft, updateDraft } = useApp();
  return (
    <Screen
      footer={
        <>
          <Button label="See my plan" onPress={() => router.push('/onboarding/preview')} />
          <Button kind="secondary" label="Back" onPress={() => router.back()} />
        </>
      }
    >
      <Title>Commute and sleep</Title>
      <Body muted>These start as adjustable defaults. Set them to match your life. Include showering, eating and winding down in the time from getting home to asleep. You can change them later in Settings.</Body>
      <Stepper
        label="Commute, one way" valueText={formatDuration(draft.commuteMin)}
        onDec={() => updateDraft({ commuteMin: Math.max(0, draft.commuteMin - 5) })}
        onInc={() => updateDraft({ commuteMin: Math.min(120, draft.commuteMin + 5) })}
        decDisabled={draft.commuteMin <= 0} incDisabled={draft.commuteMin >= 120}
      />
      <Stepper
        label="From getting home to asleep" valueText={formatDuration(draft.settleMin)}
        onDec={() => updateDraft({ settleMin: Math.max(0, draft.settleMin - 15) })}
        onInc={() => updateDraft({ settleMin: Math.min(240, draft.settleMin + 15) })}
        decDisabled={draft.settleMin <= 0} incDisabled={draft.settleMin >= 240}
      />
      <Stepper
        label="Sleep length" valueText={formatDuration(draft.sleepLengthMin)}
        onDec={() => updateDraft({ sleepLengthMin: Math.max(240, draft.sleepLengthMin - 15) })}
        onInc={() => updateDraft({ sleepLengthMin: Math.min(720, draft.sleepLengthMin + 15) })}
        decDisabled={draft.sleepLengthMin <= 240} incDisabled={draft.sleepLengthMin >= 720}
      />
      <Notice>Other defaults, like the last-caffeine time and meal timing, are also adjustable. They arrive in Settings.</Notice>
    </Screen>
  );
}
