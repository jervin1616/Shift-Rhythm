import { useRouter } from 'expo-router';

import { Body, Button, Choice, Screen, Title } from '../../components/ui';
import { useApp } from '../../state/AppProvider';

export default function PatternChoice() {
  const router = useRouter();
  const { draft, updateDraft } = useApp();
  return (
    <Screen
      footer={
        <>
          <Button label="Next" onPress={() => router.push('/onboarding/details')} />
          <Button kind="secondary" label="Back" onPress={() => router.back()} />
        </>
      }
    >
      <Title>How does your schedule work?</Title>
      <Body muted>Pick the closest match. You can change it later in Settings.</Body>
      <Choice
        label="Same days every week"
        detail="For example Monday to Friday"
        selected={draft.kind === 'fixed'}
        onPress={() => updateDraft({ kind: 'fixed' })}
      />
      <Choice
        label="Repeating cycle"
        detail="For example 4 days on, 3 days off"
        selected={draft.kind === 'cycle'}
        onPress={() => updateDraft({ kind: 'cycle' })}
      />
      <Choice
        label="Different times each day"
        detail="Pick your own start and end for each weekday"
        selected={draft.kind === 'custom'}
        onPress={() => updateDraft({ kind: 'custom' })}
      />
    </Screen>
  );
}
