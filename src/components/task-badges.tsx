import { StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/theme';
import type { Task } from '@/lib/api';
import { shortDate } from '@/lib/format';

import { Tag } from './ui';

export const PRIORIDAD_COLOR: Record<string, string> = {
  alta: Colors.danger,
  media: Colors.warning,
  baja: Colors.textFaint,
};

const PRIORIDAD_LABEL: Record<string, string> = { alta: 'Alta', media: 'Media', baja: 'Baja' };

/** Prioridad · área · vence · ↻ · ☑ n/m · proyecto · #etiquetas (como en la web). */
export function TaskBadges({ task, hoy, hideArea }: { task: Task; hoy: string; hideArea?: boolean }) {
  const venceColor = task.vencida ? Colors.danger : task.vence === hoy ? Colors.warning : Colors.textMuted;
  return (
    <View style={styles.row}>
      {task.prioridad ? <Tag color={PRIORIDAD_COLOR[task.prioridad]}>{PRIORIDAD_LABEL[task.prioridad]}</Tag> : null}
      {task.area_label && !hideArea ? <Tag>{task.area_label}</Tag> : null}
      {task.vence ? (
        <Text style={[styles.text, { color: venceColor, fontWeight: '600' }]}>
          {task.vencida ? '⚠ ' : ''}
          {shortDate(task.vence, hoy)}
        </Text>
      ) : null}
      {task.repite_label ? <Text style={[styles.text, { color: Colors.info }]}>↻ {task.repite_label}</Text> : null}
      {task.pospuesta && task.inicio ? <Text style={styles.text}>⏸ desde {shortDate(task.inicio)}</Text> : null}
      {task.progreso ? (
        <Text style={[styles.text, task.progreso[0] === task.progreso[1] && { color: Colors.success }]}>
          ☑ {task.progreso[0]}/{task.progreso[1]}
        </Text>
      ) : null}
      {task.proyecto_label ? <Text style={[styles.text, { color: Colors.textFaint }]}>↳ {task.proyecto_label}</Text> : null}
      {task.etiquetas.map((t) => (
        <Text key={t} style={[styles.text, { color: '#a78bfa' }]}>
          #{t}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  text: { color: Colors.textMuted, fontSize: 12 },
});
