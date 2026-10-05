import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type TextProps,
  type ViewStyle,
} from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';
import type { RunStatus } from '@/lib/api';

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle}>{children}</Text>
      {right}
    </View>
  );
}

export function Muted(props: TextProps) {
  return <Text {...props} style={[styles.muted, props.style]} />;
}

type IconName = ComponentProps<typeof Ionicons>['name'];

const STATUS: Record<RunStatus, { label: string; color: string; icon: IconName }> = {
  success: { label: 'Éxito', color: Colors.success, icon: 'checkmark-circle' },
  failed: { label: 'Falló', color: Colors.danger, icon: 'close-circle' },
  running: { label: 'Corriendo', color: Colors.info, icon: 'sync-circle' },
  pending: { label: 'Pendiente', color: Colors.textMuted, icon: 'time' },
  queued: { label: 'En cola', color: Colors.textMuted, icon: 'time' },
};

/** Siempre ícono + texto, como <x-run-status> en la web. */
export function RunStatusBadge({ status }: { status: RunStatus | null | undefined }) {
  if (!status) return <Muted>Sin ejecuciones</Muted>;
  const s = STATUS[status] ?? STATUS.pending;
  return (
    <View style={styles.badge}>
      <Ionicons name={s.icon} size={16} color={s.color} />
      <Text style={[styles.badgeText, { color: s.color }]}>{s.label}</Text>
    </View>
  );
}

export function Tag({ children, color = Colors.textMuted }: { children: ReactNode; color?: string }) {
  return (
    <View style={[styles.tag, { borderColor: color }]}>
      <Text style={[styles.tagText, { color }]}>{children}</Text>
    </View>
  );
}

export function Stat({
  label,
  value,
  hint,
  color,
}: {
  label: string;
  value: string;
  hint?: string;
  color?: string;
}) {
  return (
    <Card style={styles.stat}>
      <Muted style={styles.statLabel}>{label}</Muted>
      <Text style={[styles.statValue, color ? { color } : null]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {hint ? <Muted numberOfLines={1}>{hint}</Muted> : null}
    </Card>
  );
}

export function Button({
  title,
  onPress,
  loading,
  disabled,
  variant = 'primary',
  icon,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  icon?: IconName;
}) {
  const primary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.buttonPrimary : styles.buttonSecondary,
        pressed && { opacity: 0.8 },
        (disabled || loading) && { opacity: 0.5 },
      ]}>
      {loading ? (
        <ActivityIndicator color={Colors.text} />
      ) : (
        <View style={styles.buttonInner}>
          {icon ? <Ionicons name={icon} size={18} color={Colors.text} /> : null}
          <Text style={styles.buttonText}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Loading() {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={Colors.accent} size="large" />
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.center}>
      <Ionicons name="cloud-offline-outline" size={40} color={Colors.textFaint} />
      <Text style={styles.errorText}>{message}</Text>
      <Button title="Reintentar" variant="secondary" onPress={onRetry} />
    </View>
  );
}

/** Aviso en línea cuando ya hay datos en pantalla pero falló la última recarga. */
export function InlineError({ message }: { message: string }) {
  return (
    <View style={styles.inlineError}>
      <Ionicons name="warning-outline" size={16} color={Colors.warning} />
      <Text style={styles.inlineErrorText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.xl,
    marginBottom: Spacing.sm,
  },
  sectionTitle: { color: Colors.text, fontSize: 16, fontWeight: '600' },
  muted: { color: Colors.textMuted, fontSize: 13 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  badgeText: { fontSize: 13, fontWeight: '600' },
  tag: { borderWidth: 1, borderRadius: Radius.sm, paddingHorizontal: 6, paddingVertical: 1 },
  tagText: { fontSize: 11, fontWeight: '600' },
  stat: { flex: 1, minWidth: '45%', gap: 2, padding: Spacing.md },
  statLabel: { fontSize: 12 },
  statValue: { color: Colors.text, fontSize: 22, fontWeight: '700' },
  button: {
    borderRadius: Radius.md,
    paddingVertical: 12,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
  },
  buttonPrimary: { backgroundColor: Colors.accent },
  buttonSecondary: { backgroundColor: Colors.surfaceRaised },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  buttonText: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.lg, padding: Spacing.xl },
  errorText: { color: Colors.textMuted, textAlign: 'center', fontSize: 14 },
  inlineError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  inlineErrorText: { color: Colors.warning, fontSize: 13, flex: 1 },
});
