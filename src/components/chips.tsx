import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';

export function Chip({
  label,
  active,
  onPress,
  color = Colors.accent,
  badge,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
  color?: string;
  badge?: number | null;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        active && { backgroundColor: color + '26', borderColor: color },
        pressed && { opacity: 0.7 },
      ]}>
      <Text style={[styles.chipText, active && { color }]}>{label}</Text>
      {badge ? <Text style={styles.badge}>{badge}</Text> : null}
    </Pressable>
  );
}

/** Fila de chips con scroll horizontal (vistas, filtros). */
export function ChipRow({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {children}
    </ScrollView>
  );
}

/** Igual pero haciendo wrap (formularios). */
export function ChipWrap({ children }: { children: ReactNode }) {
  return <View style={styles.wrap}>{children}</View>;
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    backgroundColor: Colors.surface,
  },
  chipText: { color: Colors.textMuted, fontSize: 13, fontWeight: '600' },
  badge: { color: Colors.textFaint, fontSize: 11, fontWeight: '700' },
  row: { gap: Spacing.sm, paddingHorizontal: Spacing.lg },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
});
