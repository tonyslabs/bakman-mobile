import { Platform } from 'react-native';

/** Misma paleta que la web de bakman 1.1: fondo casi negro, zinc oscuro y acento rojo. */
export const Colors = {
  background: '#050507',
  surface: '#111114',
  surfaceRaised: '#1c1c20',
  border: '#27272a',
  text: '#f4f4f5',
  textMuted: '#a1a1aa',
  textFaint: '#71717a',
  accent: '#ef4444',
  accentPressed: '#dc2626',
  success: '#22c55e',
  danger: '#f87171',
  warning: '#fbbf24',
  info: '#60a5fa',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

export const Radius = { sm: 6, md: 10, lg: 14 } as const;

export const Mono = Platform.select({ ios: 'Menlo', default: 'monospace' });

/** Tipografías de la web: Figtree para texto y Doto (puntos) para títulos y marca. */
export const Fonts = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  display: 'Doto_500Medium',
} as const;
