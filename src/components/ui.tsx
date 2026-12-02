import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type TextProps, type ViewStyle } from 'react-native';

import { Text } from '@/components/text';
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

/** Pastillas de estado como <x-run-status> de la web: glifo + texto, nunca solo color. */
export const Tones = {
  success: { fg: '#6ee7b7', bg: 'rgba(16,185,129,0.15)', ring: 'rgba(16,185,129,0.3)' },
  danger: { fg: '#fca5a5', bg: 'rgba(239,68,68,0.15)', ring: 'rgba(239,68,68,0.3)' },
  warning: { fg: '#fcd34d', bg: 'rgba(245,158,11,0.15)', ring: 'rgba(245,158,11,0.3)' },
  orange: { fg: '#fdba74', bg: 'rgba(249,115,22,0.15)', ring: 'rgba(249,115,22,0.3)' },
  neutral: { fg: '#d4d4d8', bg: 'rgba(39,39,42,0.8)', ring: 'rgba(63,63,70,0.8)' },
  faint: { fg: '#a1a1aa', bg: 'rgba(39,39,42,0.5)', ring: 'rgba(63,63,70,0.6)' },
} as const;

export function Pill({ glyph, label, tone }: { glyph?: string; label: string; tone: keyof typeof Tones }) {
  const t = Tones[tone];
  return (
    <View style={[styles.pill, { backgroundColor: t.bg, borderColor: t.ring }]}>
      {glyph ? <Text style={[styles.pillGlyph, { color: t.fg }]}>{glyph}</Text> : null}
      <Text style={[styles.pillText, { color: t.fg }]}>{label}</Text>
    </View>
  );
}

const STATUS: Record<RunStatus, { label: string; glyph: string; tone: keyof typeof Tones }> = {
  success: { label: 'éxito', glyph: '✓', tone: 'success' },
  failed: { label: 'fallo', glyph: '✕', tone: 'danger' },
  running: { label: 'corriendo', glyph: '●', tone: 'warning' },
  pending: { label: 'pendiente', glyph: '○', tone: 'neutral' },
  queued: { label: 'pendiente', glyph: '○', tone: 'neutral' },
};

export function RunStatusBadge({ status }: { status: RunStatus | null | undefined }) {
  if (!status) return <Pill glyph="–" label="nunca corrido" tone="faint" />;
  const s = STATUS[status] ?? STATUS.pending;
  return <Pill glyph={s.glyph} label={s.label} tone={s.tone} />;
}

export function Tag({ children, tone = 'faint' }: { children: string; tone?: keyof typeof Tones }) {
  return <Pill label={children} tone={tone} />;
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
  sectionTitle: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  muted: { color: Colors.textMuted, fontSize: 13 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 2,
  },
  pillGlyph: { fontSize: 11, fontWeight: '600' },
  pillText: { fontSize: 12, fontWeight: '500' },
  stat: { flex: 1, minWidth: '45%', gap: 2, padding: Spacing.md },
  statLabel: { fontSize: 11, letterSpacing: 0.7, textTransform: 'uppercase' },
  statValue: { color: Colors.text, fontSize: 22, fontWeight: '600' },
  button: {
    borderRadius: Radius.md,
    paddingVertical: 12,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
  },
  buttonPrimary: { backgroundColor: Colors.accentPressed },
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
