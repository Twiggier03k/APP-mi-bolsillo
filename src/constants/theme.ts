import '@/global.css';
import { Platform } from 'react-native';

export const C = {
  bg: '#000000', surface: '#151515', raised: '#202020', border: '#292929',
  lime: '#EFFF00', text: '#F4F4F4', muted: '#858585', green: '#00D084',
  coral: '#FF4949', cyan: '#00C8D6', purple: '#CCB8FF', warning: '#F0BD65',
} as const;

export const Colors = {
  light: { text: C.text, background: C.bg, backgroundElement: C.surface, backgroundSelected: C.raised, textSecondary: C.muted },
  dark: { text: C.text, background: C.bg, backgroundElement: C.surface, backgroundSelected: C.raised, textSecondary: C.muted },
} as const;
export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;
export const Fonts = Platform.select({
  ios: { sans: 'system-ui', serif: 'ui-serif', rounded: 'ui-rounded', mono: 'ui-monospace' },
  default: { sans: 'normal', serif: 'serif', rounded: 'normal', mono: 'monospace' },
  web: { sans: 'var(--font-display)', serif: 'var(--font-serif)', rounded: 'var(--font-rounded)', mono: 'var(--font-mono)' },
});

export const Spacing = { half: 4, one: 8, two: 12, three: 18, four: 24, five: 32, six: 48 } as const;
export const BottomTabInset = 104;
export const MaxContentWidth = 600;
