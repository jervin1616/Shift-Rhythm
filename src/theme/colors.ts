import { useColorScheme } from 'react-native';

import { useAppearance } from '../state/AppProvider';
import { dark, kindsDark, kindsLight, light } from './palette';
import type { Colors, KindColor } from './palette';

export type { Colors, KindColor };

/** True when dark colors are in use: the user's Appearance setting, or the phone setting. */
export function useIsDark(): boolean {
  const system = useColorScheme();
  const appearance = useAppearance();
  return appearance === 'dark' || (appearance === 'system' && system === 'dark');
}

export function useColors(): Colors {
  return useIsDark() ? dark : light;
}

export function useKindColors(): Record<keyof typeof kindsLight, KindColor> {
  return useIsDark() ? kindsDark : kindsLight;
}
