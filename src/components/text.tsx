import { Text as RNText, StyleSheet, type TextProps } from 'react-native';

import { Fonts } from '@/constants/theme';

/**
 * Text con las tipografías de la web (Figtree y Doto). En RN cada peso es una familia distinta,
 * así que se traduce `fontWeight` a la familia correspondiente; `fontFamily: 'display'` usa Doto.
 */
export function Text({ style, ...props }: TextProps) {
  const flat = StyleSheet.flatten(style) ?? {};
  const weight = String(flat.fontWeight ?? '400');
  const family =
    flat.fontFamily === 'display'
      ? Fonts.display
      : (flat.fontFamily ??
        (weight === '600' || weight === '700' || weight === '800' || weight === 'bold'
          ? Fonts.semibold
          : weight === '500'
            ? Fonts.medium
            : Fonts.regular));
  return <RNText {...props} style={[style, { fontFamily: family, fontWeight: 'normal' }]} />;
}
