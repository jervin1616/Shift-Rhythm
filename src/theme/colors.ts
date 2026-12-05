import { useColorScheme } from 'react-native';

const light = {
  bg: '#FFFFFF', surface: '#F2F4F7', text: '#101828', muted: '#475467',
  primary: '#1D4ED8', onPrimary: '#FFFFFF', border: '#D0D5DD', danger: '#B42318',
};
const dark: typeof light = {
  bg: '#0B0F1A', surface: '#161B2B', text: '#F2F4F8', muted: '#A9B1C3',
  primary: '#8AB4FF', onPrimary: '#0B0F1A', border: '#2A3350', danger: '#FDA29B',
};

export type Colors = typeof light;

export type KindColor = { bg: string; fg: string };

// Every block also carries a text label, so color is never the only signal.
const kindsLight = {
  sleep: { bg: '#1E3A8A', fg: '#FFFFFF' },
  shift: { bg: '#92400E', fg: '#FFFFFF' },
  wake: { bg: '#0F766E', fg: '#FFFFFF' },
  leave: { bg: '#92400E', fg: '#FFFFFF' },
  first_meal: { bg: '#166534', fg: '#FFFFFF' },
  pre_shift_meal: { bg: '#166534', fg: '#FFFFFF' },
  shift_meal: { bg: '#166534', fg: '#FFFFFF' },
  post_shift_snack: { bg: '#166534', fg: '#FFFFFF' },
  caffeine_cutoff: { bg: '#9F1239', fg: '#FFFFFF' },
  wind_down: { bg: '#5B21B6', fg: '#FFFFFF' },
  task: { bg: '#0E7490', fg: '#FFFFFF' },
} as const;
const kindsDark = {
  sleep: { bg: '#93B4FF', fg: '#0B0F1A' },
  shift: { bg: '#FBBF77', fg: '#0B0F1A' },
  wake: { bg: '#5EEAD4', fg: '#0B0F1A' },
  leave: { bg: '#FBBF77', fg: '#0B0F1A' },
  first_meal: { bg: '#86EFAC', fg: '#0B0F1A' },
  pre_shift_meal: { bg: '#86EFAC', fg: '#0B0F1A' },
  shift_meal: { bg: '#86EFAC', fg: '#0B0F1A' },
  post_shift_snack: { bg: '#86EFAC', fg: '#0B0F1A' },
  caffeine_cutoff: { bg: '#FDA4AF', fg: '#0B0F1A' },
  wind_down: { bg: '#C4B5FD', fg: '#0B0F1A' },
  task: { bg: '#67E8F9', fg: '#0B0F1A' },
} as const;

export function useKindColors(): Record<keyof typeof kindsLight, KindColor> {
  return useColorScheme() === 'dark' ? kindsDark : kindsLight;
}

/** Dark mode follows the phone setting. Night workers use the phone in the dark. */
export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}
