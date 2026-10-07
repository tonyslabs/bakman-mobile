import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Chip, ChipRow } from '@/components/chips';
import { Separator } from '@/components/separator';
import { TaskActions } from '@/components/task-actions';
import { TaskBoard } from '@/components/task-board';
import { TaskRow } from '@/components/task-row';
import { ErrorState, InlineError, Loading, Muted } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { taskPath, type Task, type TaskConfig, type TaskEstado, type TaskListing, type TaskVista } from '@/lib/api';
import { useSession } from '@/lib/session';
import { useApi } from '@/lib/use-api';

const VISTAS: TaskVista[] = ['tablero', 'lista', 'agenda', 'inbox', 'recurrentes', 'hechas'];

export default function TasksScreen() {
  const { api } = useSession();
  const [vista, setVista] = useState<TaskVista>('tablero');
  const [seccion, setSeccion] = useState<string | null>(null);
  const [selected, setSelected] = useState<Task | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [quick, setQuick] = useState('');
  const [saving, setSaving] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const config = useApi<{ data: TaskConfig }>('/tasks/config');
  const listing = useApi<TaskListing>(`/tasks?vista=${vista}${seccion ? `&seccion=${seccion}` : ''}`, 30000);

  const flash = (text: string) => {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  };

  /** Ejecuta una acción, avisa y recarga la lista. */
  const act = async (fn: () => Promise<{ mensaje?: string } | void>, fallback?: string) => {
    setSelected(null);
    try {
      const result = await fn();
      flash((result && result.mensaje) || fallback || 'Listo');
    } catch (e) {
      flash(e instanceof Error ? e.message : String(e));
    } finally {
      listing.reload();
    }
  };

  const setEstado = (task: Task, estado: TaskEstado) =>
    act(() => api<{ mensaje: string }>(taskPath(task.id, '/estado'), { method: 'PATCH', body: { estado } }));
  const toggle = (task: Task) => setEstado(task, task.cerrada ? 'pendiente' : 'hecha');
  const posponer = (task: Task, body: { preset?: string; vence?: null }) =>
    act(() => api<{ mensaje: string }>(taskPath(task.id, '/fecha'), { method: 'PATCH', body }));
  const open = (task: Task) => {
    setSelected(null);
    router.push({ pathname: '/task/[id]', params: { id: task.id } });
  };

  const create = async () => {
    if (!quick.trim() || saving) return;
    setSaving(true);
    try {
      const { data } = await api<{ data: Task }>('/tasks', {
        method: 'POST',
        body: {
          rapida: 1,
          titulo: quick,
          estado: vista === 'inbox' ? 'inbox' : 'pendiente',
          // Sin #área en el texto: la primera área de la sección elegida.
          ...(seccion === 'trabajo' ? { area: 'up' } : {}),
        },
      });
      setQuick('');
      flash(`Creada: ${data.titulo}${data.vence ? ` · ${data.vence}` : ''}${data.repite_label ? ` · ↻ ${data.repite_label}` : ''}`);
      listing.reload();
    } catch (e) {
      flash(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const cfg = config.data?.data;
  const data = listing.data;

  const sections = useMemo(() => {
    if (!data || !cfg || vista === 'tablero') return [];
    const byId = new Map(data.data.map((t) => [t.id, t]));
    if (vista === 'agenda') {
      return (data.meta.agenda ?? []).map((g) => ({
        key: g.key,
        title: g.label,
        data: g.ids.map((id) => byId.get(id)).filter((t): t is Task => !!t),
      }));
    }
    if (vista === 'lista' || vista === 'inbox') {
      return cfg.secciones.flatMap((s) =>
        Object.entries(s.areas)
          .map(([area, label]) => ({
            key: `${s.key}-${area}`,
            title: `${s.label} · ${label}`,
            data: data.data.filter((t) => t.area === area),
          }))
          .filter((g) => g.data.length),
      );
    }
    return [{ key: vista, title: '', data: data.data }];
  }, [data, cfg, vista]);

  if ((config.loading && !cfg) || (listing.loading && !data)) return <Loading />;
  if (!cfg) return <ErrorState message={config.error ?? 'Sin datos'} onRetry={config.reload} />;
  if (!data) return <ErrorState message={listing.error ?? 'Sin datos'} onRetry={listing.reload} />;

  const counts = data.meta.counts;
  const badge: Partial<Record<TaskVista, number>> = {
    lista: counts.lista,
    agenda: counts.agenda,
    inbox: counts.inbox,
    recurrentes: counts.recurrentes,
  };

  const header = (
    <View style={styles.header}>
      <ChipRow>
        <Chip label="Todo" active={!seccion} onPress={() => setSeccion(null)} color={Colors.text} />
        {cfg.secciones.map((s) => (
          <Chip
            key={s.key}
            label={s.label}
            badge={counts.secciones[s.key]}
            active={seccion === s.key}
            color={Colors.text}
            onPress={() => setSeccion(s.key)}
          />
        ))}
      </ChipRow>
      <ChipRow>
        {VISTAS.map((v) => (
          <Chip key={v} label={cfg.vistas[v]} badge={badge[v]} active={vista === v} onPress={() => setVista(v)} />
        ))}
      </ChipRow>
      <View style={styles.quick}>
        <TextInput
          value={quick}
          onChangeText={setQuick}
          onSubmitEditing={create}
          placeholder="Nueva tarea…  #area !alta @mañana *semanal:lun"
          placeholderTextColor={Colors.textFaint}
          style={styles.quickInput}
          returnKeyType="send"
          autoCapitalize="sentences"
        />
        <Pressable onPress={create} disabled={!quick.trim() || saving} style={styles.quickButton} hitSlop={8}>
          {saving ? (
            <ActivityIndicator color={Colors.text} />
          ) : (
            <Ionicons name="add" size={24} color={quick.trim() ? Colors.text : Colors.textFaint} />
          )}
        </Pressable>
      </View>
      {counts.vencidas && vista !== 'agenda' ? (
        <Pressable onPress={() => setVista('agenda')} style={styles.overdue}>
          <Ionicons name="warning-outline" size={14} color={Colors.danger} />
          <Text style={styles.overdueText}>
            {counts.vencidas} vencida{counts.vencidas > 1 ? 's' : ''} — ver agenda
          </Text>
        </Pressable>
      ) : null}
      {listing.error ? <InlineError message={listing.error} /> : null}
      {!data.meta.available ? <InlineError message="bakman no puede escribir en el vault (¿montado?)." /> : null}
    </View>
  );

  return (
    <View style={styles.screen}>
      {vista === 'tablero' ? (
        <>
          {header}
          <TaskBoard
            tasks={data.data}
            config={cfg}
            hoy={data.meta.hoy}
            refreshing={listing.refreshing}
            onRefresh={listing.refresh}
            onMove={setEstado}
            onPress={open}
            onLongPress={setSelected}
          />
        </>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(t) => t.id}
          ListHeaderComponent={header}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) =>
            section.title ? (
              <Text style={[styles.sectionTitle, section.key === 'vencidas' && { color: Colors.danger }, section.key === 'hoy' && { color: Colors.warning }]}>
                {section.title} <Text style={styles.sectionCount}>{section.data.length}</Text>
              </Text>
            ) : null
          }
          renderItem={({ item }) => (
            <TaskRow
              task={item}
              hoy={data.meta.hoy}
              hideArea={vista === 'lista' || vista === 'inbox'}
              onToggle={toggle}
              onTomorrow={(t) => posponer(t, { preset: '+1 day' })}
              onPress={open}
              onLongPress={setSelected}
            />
          )}
          ItemSeparatorComponent={Separator}
          ListEmptyComponent={<Muted style={styles.empty}>Nada por aquí.</Muted>}
          ListFooterComponent={
            data.data.length ? (
              <Muted style={styles.footer}>Desliza → hecha · ← mañana · mantén presionada para más</Muted>
            ) : null
          }
          refreshControl={
            <RefreshControl refreshing={listing.refreshing} onRefresh={listing.refresh} tintColor={Colors.accent} />
          }
        />
      )}

      <TaskActions
        task={selected}
        config={cfg}
        onClose={() => setSelected(null)}
        onEstado={setEstado}
        onPosponer={posponer}
        onEditar={open}
      />

      {toast ? (
        <View style={styles.toast} pointerEvents="none">
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  header: { gap: Spacing.sm, paddingTop: Spacing.md, paddingBottom: Spacing.sm },
  quick: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  quickInput: { flex: 1, color: Colors.text, paddingHorizontal: Spacing.md, paddingVertical: 10, fontSize: 15 },
  quickButton: { paddingHorizontal: Spacing.md, paddingVertical: 8 },
  overdue: { flexDirection: 'row', alignItems: 'center', gap: 6, marginHorizontal: Spacing.lg },
  overdueText: { color: Colors.danger, fontSize: 13, fontWeight: '600' },
  sectionTitle: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  sectionCount: { color: Colors.textFaint, fontWeight: '400' },
  empty: { textAlign: 'center', padding: Spacing.xl },
  footer: { textAlign: 'center', padding: Spacing.lg, fontSize: 12, color: Colors.textFaint },
  toast: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    bottom: Spacing.lg,
    backgroundColor: Colors.surfaceRaised,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  toastText: { color: Colors.text, fontSize: 14 },
});
