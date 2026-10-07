import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import type { SharedValue } from 'react-native-reanimated';

import { Colors, Radius, Spacing } from '@/constants/theme';
import type { Task } from '@/lib/api';

import { PRIORIDAD_COLOR, TaskBadges } from './task-badges';

/**
 * Fila de lista/agenda. Deslizar a la derecha = hecha (o reprogramar si es recurrente);
 * a la izquierda = posponer a mañana. Tocar abre la tarea; mantener presionada abre las acciones.
 */
export function TaskRow({
  task,
  hoy,
  hideArea,
  onToggle,
  onTomorrow,
  onPress,
  onLongPress,
}: {
  task: Task;
  hoy: string;
  hideArea?: boolean;
  onToggle: (task: Task) => void;
  onTomorrow: (task: Task) => void;
  onPress: (task: Task) => void;
  onLongPress: (task: Task) => void;
}) {
  const swipe = useRef<SwipeableMethods>(null);
  const translation = useRef<SharedValue<number> | null>(null);

  const left = (_: SharedValue<number>, t: SharedValue<number>) => {
    translation.current = t;
    return (
      <View style={[styles.action, styles.actionLeft]}>
        <Ionicons name={task.repite ? 'repeat' : 'checkmark-circle'} size={22} color={Colors.text} />
        <Text style={styles.actionText}>{task.cerrada ? 'Reabrir' : task.repite ? 'Hecha ↻' : 'Hecha'}</Text>
      </View>
    );
  };
  const right = (_: SharedValue<number>, t: SharedValue<number>) => {
    translation.current = t;
    return (
      <View style={[styles.action, styles.actionRight]}>
        <Text style={styles.actionText}>Mañana</Text>
        <Ionicons name="time-outline" size={22} color={Colors.text} />
      </View>
    );
  };

  return (
    <ReanimatedSwipeable
      ref={swipe}
      friction={1.6}
      leftThreshold={70}
      rightThreshold={70}
      renderLeftActions={left}
      renderRightActions={task.cerrada ? undefined : right}
      onSwipeableOpen={() => {
        // El signo del desplazamiento dice qué lado se abrió (más fiable que `direction` entre versiones).
        const dx = translation.current?.value ?? 0;
        swipe.current?.close();
        if (dx > 0) onToggle(task);
        else if (dx < 0) onTomorrow(task);
      }}>
      <Pressable
        onPress={() => onPress(task)}
        onLongPress={() => onLongPress(task)}
        delayLongPress={350}
        style={({ pressed }) => [styles.row, pressed && styles.pressed, task.cerrada && styles.done]}>
        <View style={[styles.prio, { backgroundColor: PRIORIDAD_COLOR[task.prioridad ?? 'baja'] }]} />
        <Pressable hitSlop={10} onPress={() => onToggle(task)}>
          <Ionicons
            name={task.cerrada ? 'checkmark-circle' : 'ellipse-outline'}
            size={24}
            color={task.cerrada ? Colors.success : Colors.textFaint}
          />
        </Pressable>
        <View style={styles.main}>
          <Text style={[styles.title, task.cerrada && styles.strike]} numberOfLines={2}>
            {task.titulo}
          </Text>
          <TaskBadges task={task} hoy={hoy} hideArea={hideArea} />
        </View>
      </Pressable>
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingRight: Spacing.lg,
    paddingLeft: Spacing.md,
    backgroundColor: Colors.surface,
  },
  pressed: { backgroundColor: Colors.surfaceRaised },
  done: { opacity: 0.5 },
  prio: { width: 3, alignSelf: 'stretch', borderRadius: 2 },
  main: { flex: 1, gap: 5 },
  title: { color: Colors.text, fontSize: 15, fontWeight: '500' },
  strike: { textDecorationLine: 'line-through' },
  action: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.xl },
  actionLeft: { backgroundColor: Colors.success, justifyContent: 'flex-start', borderRadius: Radius.sm },
  actionRight: { backgroundColor: Colors.info, justifyContent: 'flex-end', borderRadius: Radius.sm },
  actionText: { color: Colors.text, fontWeight: '700', fontSize: 14 },
});
