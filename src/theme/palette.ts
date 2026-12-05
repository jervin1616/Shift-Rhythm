// Pure color tables (no React Native imports) so tests can check contrast.

export const light = {
  bg: '#F0F2F5', surface: '#FFFFFF', surface2: '#E7EAF0', text: '#101828', muted: '#4B5565',
  primary: '#1D4ED8', onPrimary: '#FFFFFF', border: '#D6DAE3', danger: '#B42318', success: '#15803D',
  hero: '#1E40AF', heroText: '#FFFFFF', heroMuted: '#DCE6FF', tabBar: '#FFFFFF', shadow: '#101828',
};

/** Near-black page, raised cards, softened (not pure white) text so it is easy on night eyes. */
export const dark: typeof light = {
  bg: '#0B0D12', surface: '#151923', surface2: '#1E2330', text: '#F2F4F8', muted: '#A3ACC2',
  primary: '#7BA5FF', onPrimary: '#071022', border: '#2A3145', danger: '#FF9A92', success: '#4ADE80',
  hero: '#1B2E6B', heroText: '#FFFFFF', heroMuted: '#C9D6FF', tabBar: '#0F121A', shadow: '#000000',
};

export type Colors = typeof light;

export const kindsLight = {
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

export const kindsDark = {
  sleep: { bg: '#93B4FF', fg: '#0B0D12' },
  shift: { bg: '#FBBF77', fg: '#0B0D12' },
  wake: { bg: '#5EEAD4', fg: '#0B0D12' },
  leave: { bg: '#FBBF77', fg: '#0B0D12' },
  first_meal: { bg: '#86EFAC', fg: '#0B0D12' },
  pre_shift_meal: { bg: '#86EFAC', fg: '#0B0D12' },
  shift_meal: { bg: '#86EFAC', fg: '#0B0D12' },
  post_shift_snack: { bg: '#86EFAC', fg: '#0B0D12' },
  caffeine_cutoff: { bg: '#FDA4AF', fg: '#0B0D12' },
  wind_down: { bg: '#C4B5FD', fg: '#0B0D12' },
  task: { bg: '#67E8F9', fg: '#0B0D12' },
} as const;

export type KindColor = { bg: string; fg: string };
export type Appearance = 'system' | 'light' | 'dark';

function channel(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}
/** WCAG contrast ratio between two '#RRGGBB' colors. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
