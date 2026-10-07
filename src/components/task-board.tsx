import Ionicons from '@expo/vector-icons/Ionicons';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';
import type { Task, TaskConfig, TaskEstado } from '@/lib/api';

import { ESTADO_COLOR } from './task-actions';
import { PRIORIDAD_COLOR, TaskBadges } from './task-badges';

/**
 * Tablero para el teléfono: columnas por estado que se pasan de lado (una casi entera por
 * pantalla). Mover = flechas ◀ ▶ de cada tarjeta (estado anterior / siguiente) o mantener
 * presionada para elegir cualquier estado.
 */
export function TaskBoard({
  tasks,
  config,
  hoy,
  refreshing,
  onRefresh,
  onMove,
  onPress,
  onLongPress,
}: {
  tasks: Task[];
  config: TaskConfig;
  hoy: string;
  refreshing: boolean;
  onRefresh: () => void;
  onMove: (task: Task, estado: TaskEstado) => void;
  onPress: (task: Task) => void;
  onLongPress: (task: Task) => void;
}) {
  const { width } = useWindowDimensions();
  const colWidth = Math.min(width * 0.84, 380);
  const estados = (Object.keys(config.estados) as TaskEstado[]).filter((e) => e !== 'cancelada');

  return (
    <FlatList
      horizontal
      data={estados}
      keyExtractor={(e) => e}
      snapToInterval={colWidth + Spacing.md}
      // Una columna por gesto: sin esto el impulso de un swipe rápido salta varias.
      disableIntervalMomentum
      decelerationRate="fast"
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.columns}
      renderItem={({ item: estado, index }) => {
        const items = tasks.filter((t) => t.estado === estado);
        const prev = estados[index - 1];
        const next = estados[index + 1];
        return (
          <View style={[styles.column, { width: colWidth }]}>
            <View style={styles.colHeader}>
              <View style={[styles.dot, { backgroundColor: ESTADO_COLOR[estado] }]} />
              <Text style={styles.colTitle}>{config.estados[estado]}</Text>
              <Text style={styles.colCount}>{items.length}</Text>
            </View>
            <FlatList
              data={items}
              keyExtractor={(t) => t.id}
              nestedScrollEnabled
              contentContainerStyle={styles.cards}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
              ListEmptyComponent={<Text style={styles.empty}>Vacío</Text>}
              renderItem={({ item: task }) => (
                <Pressable
                  onPress={() => onPress(task)}
                  onLongPress={() => onLongPress(task)}
                  delayLongPress={300}
                  style={({ pressed }) => [
                    styles.card,
                    { borderLeftColor: PRIORIDAD_COLOR[task.prioridad ?? 'baja'] },
                    pressed && styles.pressed,
                    task.cerrada && { opacity: 0.6 },
                  ]}>
                  <Text style={[styles.title, task.cerrada && styles.strike]}>{task.titulo}</Text>
                  <TaskBadges task={task} hoy={hoy} />
                  {task.progreso ? (
                    <View style={styles.progress}>
                      <View style={[styles.progressFill, { width: `${(100 * task.progreso[0]) / task.progreso[1]}%` }]} />
                    </View>
                  ) : null}
                  <View style={styles.moves}>
                    {prev ? (
                      <Pressable hitSlop={8} style={styles.move} onPress={() => onMove(task, prev)}>
                        <Ionicons name="chevron-back" size={14} color={Colors.textMuted} />
                        <Text style={styles.moveText}>{config.estados[prev]}</Text>
                      </Pressable>
                    ) : (
                      <View />
                    )}
                    {next ? (
                      <Pressable hitSlop={8} style={styles.move} onPress={() => onMove(task, next)}>
                        <Text style={[styles.moveText, next === 'hecha' && { color: Colors.success }]}>
                          {config.estados[next]}
                        </Text>
                        <Ionicons name="chevron-forward" size={14} color={next === 'hecha' ? Colors.success : Colors.textMuted} />
                      </Pressable>
                    ) : null}
                  </View>
                </Pressable>
              )}
            />
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  columns: { gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
  column: { backgroundColor: Colors.background, borderRadius: Radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: Colors.border },
  colHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.md },
  dot: { width: 8, height: 8, borderRadius: 4 },
  colTitle: { color: Colors.text, fontWeight: '700', fontSize: 14, textTransform: 'uppercase', flex: 1 },
  colCount: { color: Colors.textFaint, fontSize: 13 },
  cards: { gap: Spacing.sm, paddingHorizontal: Spacing.sm, paddingBottom: Spacing.xl },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderLeftWidth: 4,
    padding: Spacing.md,
    gap: 6,
  },
  pressed: { backgroundColor: Colors.surfaceRaised },
  title: { color: Colors.text, fontSize: 15, fontWeight: '500' },
  strike: { textDecorationLine: 'line-through' },
  progress: { height: 3, borderRadius: 2, backgroundColor: Colors.surfaceRaised, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: Colors.success },
  moves: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  move: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: 2 },
  moveText: { color: Colors.textMuted, fontSize: 12, fontWeight: '600' },
  empty: { color: Colors.textFaint, textAlign: 'center', padding: Spacing.xl, fontSize: 13 },
});
