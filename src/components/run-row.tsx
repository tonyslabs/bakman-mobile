import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Colors, Spacing } from '@/constants/theme';
import type { Run } from '@/lib/api';
import { bytes, dateTime, duration, relative } from '@/lib/format';

import { Muted, RunStatusBadge } from './ui';

/** Fila de historial. Si el run dejó log, se abre al tocarla. */
export function RunRow({ run, showJob }: { run: Run; showJob?: boolean }) {
  const open = run.has_log
    ? () => router.push({ pathname: '/run/[id]', params: { id: run.id, title: run.job?.name ?? '' } })
    : undefined;

  return (
    <Pressable
      onPress={open}
      disabled={!open}
      style={({ pressed }) => [styles.row, pressed && open ? styles.pressed : null]}>
      <View style={styles.main}>
        <View style={styles.top}>
          {showJob && run.job ? (
            <Text style={styles.job} numberOfLines={1}>
              {run.job.name}
            </Text>
          ) : null}
          <RunStatusBadge status={run.status} />
        </View>
        <Muted>
          {dateTime(run.started_at)} ({relative(run.started_at)}) · {duration(run.duration_seconds)}
          {run.size_bytes ? ` · ${bytes(run.size_bytes)}` : ''}
        </Muted>
        {run.status === 'failed' && run.error_message ? (
          <Text style={styles.error} numberOfLines={3}>
            {run.error_message}
          </Text>
        ) : null}
      </View>
      {open ? <Ionicons name="document-text-outline" size={18} color={Colors.textFaint} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.surface,
  },
  pressed: { backgroundColor: Colors.surfaceRaised },
  main: { flex: 1, gap: 3 },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  job: { color: Colors.text, fontSize: 14, fontWeight: '600', flexShrink: 1 },
  error: { color: Colors.danger, fontSize: 12 },
});
