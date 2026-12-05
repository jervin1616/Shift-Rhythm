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

/** Dark mode follows the phone setting. Night workers use the phone in the dark. */
export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}
