import { Body, Button, Notice, Screen, Title } from '../../components/ui';
import { useApp } from '../../state/AppProvider';

// Temporary settings. Editing the schedule and defaults arrives next in Phase 5.
export default function Settings() {
  const { resetAppState } = useApp();
  return (
    <Screen>
      <Title>Settings</Title>
      <Notice>Planning tool, not medical advice. It only suggests times for you to adjust.</Notice>
      <Body muted>Schedule and defaults editing is coming next. For now you can redo setup.</Body>
      <Button kind="secondary" label="Redo setup" hint="Clears your saved schedule" onPress={() => void resetAppState()} />
    </Screen>
  );
}
