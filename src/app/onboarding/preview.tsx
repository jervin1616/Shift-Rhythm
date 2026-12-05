import { useRouter } from 'expo-router';
import { useState } from 'react';

import { Body, Button, ErrorText, Notice, Screen, Title } from '../../components/ui';
import { PlanPreview } from '../../components/PlanPreview';
import { draftToPattern, draftToPrefs } from '../../state/draft';
import { useApp } from '../../state/AppProvider';

// Phase 7 inserts the paywall between this screen and the home screen.
export default function Preview() {
  const router = useRouter();
  const { draft, saveAppState, resetDraft, appState } = useApp();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pattern = draftToPattern(draft);
  const prefs = draftToPrefs(draft);

  const finish = async () => {
    setSaving(true);
    setError(null);
    try {
      await saveAppState({ pattern, prefs: { ...(appState?.prefs ?? {}), ...prefs } });
      resetDraft();
      router.replace('/');
    } catch {
      setError('Your plan could not be saved on this device. Try again.');
      setSaving(false);
    }
  };

  return (
    <Screen
      footer={
        <>
          {error ? <ErrorText>{error}</ErrorText> : null}
          <Button label={saving ? 'Saving...' : 'Looks good'} disabled={saving} onPress={() => void finish()} />
          <Button kind="secondary" label="Back" disabled={saving} onPress={() => router.back()} />
        </>
      }
    >
      <Title>Your plan</Title>
      <Body muted>Here are your next three days. Every time is an adjustable default.</Body>
      <PlanPreview input={{ pattern, prefs }} days={3} />
      <Notice>Planning tool, not medical advice.</Notice>
    </Screen>
  );
}
