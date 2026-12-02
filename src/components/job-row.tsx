import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { Colors, Spacing } from '@/constants/theme';
import type { Job } from '@/lib/api';
import { relative, TYPE_LABELS } from '@/lib/format';

import { Muted, RunStatusBadge, Tag } from './ui';

export function JobRow({ job }: { job: Job }) {
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/job/[id]', params: { id: job.id } })}
      style={({ pressed }) => [styles.row, !job.enabled && styles.dim, pressed && styles.pressed]}>
      <View style={styles.main}>
        <View style={styles.titleRow}>
          <Text style={styles.name} numberOfLines={1}>
            {job.name}
          </Text>
          {job.stuck ? <Tag tone="orange">colgado</Tag> : null}
          {job.overdue ? <Tag tone="warning">atrasado</Tag> : null}
          {!job.enabled ? <Tag>desactivado</Tag> : null}
        </View>
        <Muted>
          {TYPE_LABELS[job.type] ?? job.type}
          {job.connection ? ` · ${job.connection}` : job.target ? ` · ${job.target}` : ''}
        </Muted>
        <View style={styles.statusRow}>
          <RunStatusBadge status={job.last_run?.status} />
          <Muted>{job.last_run ? relative(job.last_run.started_at) : ''}</Muted>
          {job.next_run ? <Muted>· próxima {relative(job.next_run)}</Muted> : null}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={Colors.textFaint} />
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
  dim: { opacity: 0.55 },
  main: { flex: 1, gap: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexWrap: 'wrap' },
  name: { color: Colors.text, fontSize: 15, fontWeight: '600', flexShrink: 1 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexWrap: 'wrap' },
});
