import Ionicons from '@expo/vector-icons/Ionicons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Radius, Spacing } from '@/constants/theme';
import type { Task, TaskConfig, TaskEstado } from '@/lib/api';

import { Chip, ChipWrap } from './chips';

const ESTADO_COLOR: Record<TaskEstado, string> = {
  inbox: Colors.textMuted,
  pendiente: Colors.info,
  'en-curso': Colors.warning,
  bloqueada: '#fb923c',
  hecha: Colors.success,
  cancelada: Colors.textFaint,
};

export { ESTADO_COLOR };

/**
 * Hoja de acciones de una tarea (mantener presionada): mover de estado, posponer, editar.
 * Es la forma de "arrastrar" en el teléfono.
 */
export function TaskActions({
  task,
  config,
  onClose,
  onEstado,
  onPosponer,
  onEditar,
}: {
  task: Task | null;
  config: TaskConfig;
  onClose: () => void;
  onEstado: (task: Task, estado: TaskEstado) => void;
  onPosponer: (task: Task, body: { preset?: string; vence?: null }) => void;
  onEditar: (task: Task) => void;
}) {
  const insets = useSafeAreaInsets();
  if (!task) return null;

  return (
    <Modal transparent animationType="slide" visible onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + Spacing.lg }]}>
        <View style={styles.handle} />
        <Text style={styles.title} numberOfLines={2}>
          {task.titulo}
        </Text>
        {task.repite_label ? (
          <Text style={styles.hint}>↻ {task.repite_label}: al marcarla hecha se reprograma.</Text>
        ) : null}
        <ScrollView>
          <Text style={styles.label}>Mover a</Text>
          <ChipWrap>
            {(Object.keys(config.estados) as TaskEstado[]).map((e) => (
              <Chip
                key={e}
                label={config.estados[e]}
                active={task.estado === e}
                color={ESTADO_COLOR[e]}
                onPress={() => onEstado(task, e)}
              />
            ))}
          </ChipWrap>

          {!task.cerrada ? (
            <>
              <Text style={styles.label}>Fecha</Text>
              <ChipWrap>
                {config.posponer.map((p) => (
                  <Chip key={p.preset} label={p.label} onPress={() => onPosponer(task, { preset: p.preset })} />
                ))}
                {task.vence ? <Chip label="Quitar fecha" onPress={() => onPosponer(task, { vence: null })} /> : null}
              </ChipWrap>
            </>
          ) : null}

          <Pressable style={({ pressed }) => [styles.edit, pressed && { opacity: 0.7 }]} onPress={() => onEditar(task)}>
            <Ionicons name="create-outline" size={18} color={Colors.text} />
            <Text style={styles.editText}>Abrir / editar</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#000a' },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    padding: Spacing.lg,
    maxHeight: '75%',
    borderColor: Colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.border, marginBottom: Spacing.md },
  title: { color: Colors.text, fontSize: 17, fontWeight: '700' },
  hint: { color: Colors.info, fontSize: 12, marginTop: 4 },
  label: { color: Colors.textFaint, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', marginTop: Spacing.lg, marginBottom: Spacing.sm },
  edit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.xl,
    backgroundColor: Colors.surfaceRaised,
    borderRadius: Radius.md,
    paddingVertical: 12,
  },
  editText: { color: Colors.text, fontSize: 15, fontWeight: '600' },
});
