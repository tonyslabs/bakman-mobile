import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Chip, ChipWrap } from '@/components/chips';
import { ESTADO_COLOR } from '@/components/task-actions';
import { PRIORIDAD_COLOR } from '@/components/task-badges';
import { Button, Card, ErrorState, InlineError, Loading, Muted } from '@/components/ui';
import { Colors, Mono, Radius, Spacing } from '@/constants/theme';
import { ApiError, taskPath, type Task, type TaskConfig, type TaskEstado } from '@/lib/api';
import { shortDate } from '@/lib/format';
import { useSession } from '@/lib/session';
import { useApi } from '@/lib/use-api';

type Tipo = '' | 'diaria' | 'habiles' | 'semanal' | 'mensual' | 'anual' | 'cada';

const TIPOS: { key: Tipo; label: string }[] = [
  { key: '', label: 'No se repite' },
  { key: 'diaria', label: 'Cada día' },
  { key: 'habiles', label: 'Hábiles' },
  { key: 'semanal', label: 'Semanal' },
  { key: 'mensual', label: 'Mensual' },
  { key: 'anual', label: 'Anual' },
  { key: 'cada', label: 'Cada N…' },
];

interface Form {
  titulo: string;
  estado: TaskEstado;
  prioridad: string | null;
  area: string | null;
  vence: string;
  inicio: string;
  proyecto: string;
  etiquetas: string;
  cuerpo: string;
  tipo: Tipo;
  dias: string[];
  diaMes: string;
  n: string;
  unidad: 'd' | 's' | 'm';
  desde: 'vence' | 'completada';
  hasta: string;
}

/** Regla guardada ("semanal:lun,jue") ↔ campos del formulario, igual que el constructor de la web. */
function toForm(t: Task): Form {
  const [tipo, arg] = (t.repite ?? '').split(':');
  const cada = tipo === 'cada' ? /^(\d+)([dsm])$/.exec(arg ?? '') : null;
  return {
    titulo: t.titulo,
    estado: t.estado,
    prioridad: t.prioridad,
    area: t.area,
    vence: t.vence ?? '',
    inicio: t.inicio ?? '',
    proyecto: t.proyecto ?? '',
    etiquetas: t.etiquetas.join(', '),
    cuerpo: t.cuerpo,
    tipo: (tipo as Tipo) || '',
    dias: tipo === 'semanal' && arg ? arg.split(',') : [],
    diaMes: tipo === 'mensual' && arg ? arg : '',
    n: cada ? cada[1] : '1',
    unidad: cada ? (cada[2] as Form['unidad']) : 'd',
    desde: t.repite_desde,
    hasta: t.repite_hasta ?? '',
  };
}

function rule(f: Form): string | null {
  switch (f.tipo) {
    case '':
      return null;
    case 'semanal':
      return f.dias.length ? `semanal:${f.dias.join(',')}` : 'semanal';
    case 'mensual':
      return f.diaMes ? `mensual:${f.diaMes}` : 'mensual';
    case 'cada':
      return `cada:${Math.max(1, parseInt(f.n, 10) || 1)}${f.unidad}`;
    default:
      return f.tipo;
  }
}

const addDays = (ymd: string, days: number) => {
  const [y, m, d] = ymd.split('-').map(Number);
  const date = new Date(y, m - 1, d + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

export default function TaskScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const config = useApi<{ data: TaskConfig }>('/tasks/config');
  const detail = useApi<{ data: Task }>(taskPath(id));
  // El editor se monta una vez con la primera carga: las recargas al volver no pisan lo que se está editando.
  const [initial, setInitial] = useState<Task | null>(null);
  if (detail.data && !initial) setInitial(detail.data.data);

  const cfg = config.data?.data;
  if (!initial || !cfg) {
    const message = detail.error ?? config.error;
    if (message && !initial) return <ErrorState message={message} onRetry={() => (detail.reload(), config.reload())} />;
    return <Loading />;
  }

  return <TaskEditor initial={initial} cfg={cfg} id={id} />;
}

function TaskEditor({ initial, cfg, id }: { initial: Task; cfg: TaskConfig; id: string }) {
  const { api } = useSession();
  const [task, setTask] = useState<Task>(initial);
  const [form, setForm] = useState<Form>(() => toForm(initial));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));
  const hoy = cfg.hoy;

  const toggleSub = async (indice: number, hecha: boolean) => {
    try {
      const { data } = await api<{ data: Task }>(taskPath(task.id, `/subtareas/${indice}`), {
        method: 'PATCH',
        body: { hecha },
      });
      setTask(data);
      // El cuerpo cambió en el servidor (esa línea): si no lo estabas editando, se toma el nuevo.
      if (form.cuerpo === task.cuerpo) set('cuerpo', data.cuerpo);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const { data, mensaje } = await api<{ data: Task; mensaje: string }>(taskPath(task.id), {
        method: 'PUT',
        body: {
          titulo: form.titulo,
          estado: form.estado,
          prioridad: form.prioridad,
          area: form.area,
          vence: form.vence || null,
          inicio: form.inicio || null,
          proyecto: form.proyecto || null,
          etiquetas: form.etiquetas,
          cuerpo: form.cuerpo,
          hash: task.hash,
          repite: rule(form),
          repite_desde: form.desde,
          repite_hasta: form.hasta || null,
        },
      });
      setTask(data);
      setForm(toForm(data));
      if (data.id !== id) router.setParams({ id: data.id });
      Alert.alert('Guardada', mensaje);
      router.back();
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 409
          ? 'La nota cambió en Obsidian mientras la editabas. Vuelve a abrirla para ver la versión nueva.'
          : e instanceof Error
            ? e.message
            : String(e),
      );
    } finally {
      setSaving(false);
    }
  };

  const remove = () =>
    Alert.alert('Borrar tarea', `¿Borrar «${task.titulo}»? Queda 30 días en .stversions del homelab.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: async () => {
          try {
            await api(taskPath(task.id), { method: 'DELETE' });
            router.back();
          } catch (e) {
            setError(e instanceof Error ? e.message : String(e));
          }
        },
      },
    ]);

  const dateChips = (key: 'vence' | 'inicio' | 'hasta') => (
    <View style={styles.dateRow}>
      <TextInput
        value={form[key]}
        onChangeText={(v) => set(key, v)}
        placeholder="AAAA-MM-DD"
        placeholderTextColor={Colors.textFaint}
        style={[styles.input, styles.dateInput]}
        keyboardType="numbers-and-punctuation"
        maxLength={10}
      />
      <ChipWrap>
        <Chip label="Hoy" active={form[key] === hoy} onPress={() => set(key, hoy)} />
        <Chip label="Mañana" active={form[key] === addDays(hoy, 1)} onPress={() => set(key, addDays(hoy, 1))} />
        <Chip label="+1 sem" onPress={() => set(key, addDays(form[key] || hoy, 7))} />
        {form[key] ? <Chip label="Quitar" onPress={() => set(key, '')} /> : null}
      </ChipWrap>
      {form[key] ? <Muted>{shortDate(form[key], hoy)}</Muted> : null}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen
        options={{
          title: 'Tarea',
          headerRight: () => (
            <Pressable onPress={remove} hitSlop={10}>
              <Ionicons name="trash-outline" size={20} color={Colors.danger} />
            </Pressable>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {error ? <InlineError message={error} /> : null}

        <TextInput
          value={form.titulo}
          onChangeText={(v) => set('titulo', v)}
          style={styles.titleInput}
          multiline
          placeholder="Título"
          placeholderTextColor={Colors.textFaint}
        />
        {task.veces ? (
          <Muted>
            ↻ Hecha {task.veces} {task.veces === 1 ? 'vez' : 'veces'}
            {task.ultima ? `, la última ${shortDate(task.ultima)}` : ''}
          </Muted>
        ) : null}

        {task.subtareas.length ? (
          <Card style={styles.card}>
            <Text style={styles.label}>
              Subtareas {task.progreso ? `${task.progreso[0]}/${task.progreso[1]}` : ''}
            </Text>
            {task.subtareas.map((s) => (
              <Pressable key={s.indice} style={styles.sub} onPress={() => toggleSub(s.indice, !s.hecha)}>
                <Ionicons
                  name={s.hecha ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={s.hecha ? Colors.success : Colors.textFaint}
                />
                <Text style={[styles.subText, s.hecha && styles.strike]}>{s.texto}</Text>
              </Pressable>
            ))}
          </Card>
        ) : null}

        <Text style={styles.label}>Estado</Text>
        <ChipWrap>
          {(Object.keys(cfg.estados) as TaskEstado[]).map((e) => (
            <Chip key={e} label={cfg.estados[e]} active={form.estado === e} color={ESTADO_COLOR[e]} onPress={() => set('estado', e)} />
          ))}
        </ChipWrap>

        <Text style={styles.label}>Prioridad</Text>
        <ChipWrap>
          {Object.entries(cfg.prioridades).map(([k, label]) => (
            <Chip key={k} label={label} active={form.prioridad === k} color={PRIORIDAD_COLOR[k]} onPress={() => set('prioridad', k)} />
          ))}
        </ChipWrap>

        {cfg.secciones.map((s) => (
          <View key={s.key}>
            <Text style={styles.label}>{s.label}</Text>
            <ChipWrap>
              {Object.entries(s.areas).map(([k, label]) => (
                <Chip key={k} label={label} active={form.area === k} onPress={() => set('area', k)} />
              ))}
            </ChipWrap>
          </View>
        ))}

        <Text style={styles.label}>Vence</Text>
        {dateChips('vence')}

        <Text style={styles.label}>↻ Repetición</Text>
        <ChipWrap>
          {TIPOS.map((t) => (
            <Chip key={t.key} label={t.label} active={form.tipo === t.key} color={Colors.info} onPress={() => set('tipo', t.key)} />
          ))}
        </ChipWrap>
        {form.tipo === 'semanal' ? (
          <View style={styles.days}>
            {Object.entries(cfg.dias).map(([dia, letra]) => {
              const on = form.dias.includes(dia);
              return (
                <Pressable
                  key={dia}
                  onPress={() =>
                    set('dias', on ? form.dias.filter((d) => d !== dia) : Object.keys(cfg.dias).filter((d) => d === dia || form.dias.includes(d)))
                  }
                  style={[styles.day, on && styles.dayOn]}>
                  <Text style={[styles.dayText, on && { color: Colors.text }]}>{letra}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {form.tipo === 'mensual' ? (
          <View style={styles.inline}>
            <Muted>Día</Muted>
            <TextInput
              value={form.diaMes === 'ultimo' ? '' : form.diaMes}
              onChangeText={(v) => set('diaMes', v.replace(/\D/g, ''))}
              placeholder="= vence"
              placeholderTextColor={Colors.textFaint}
              keyboardType="number-pad"
              maxLength={2}
              style={[styles.input, styles.small]}
            />
            <Chip label="Último día" active={form.diaMes === 'ultimo'} onPress={() => set('diaMes', form.diaMes === 'ultimo' ? '' : 'ultimo')} />
          </View>
        ) : null}
        {form.tipo === 'cada' ? (
          <View style={styles.inline}>
            <TextInput
              value={form.n}
              onChangeText={(v) => set('n', v.replace(/\D/g, ''))}
              keyboardType="number-pad"
              maxLength={3}
              style={[styles.input, styles.small]}
            />
            {(['d', 's', 'm'] as const).map((u) => (
              <Chip key={u} label={{ d: 'días', s: 'semanas', m: 'meses' }[u]} active={form.unidad === u} onPress={() => set('unidad', u)} />
            ))}
          </View>
        ) : null}
        {form.tipo ? (
          <>
            <Muted style={styles.help}>La próxima fecha se cuenta desde…</Muted>
            <ChipWrap>
              <Chip label="La fecha programada" active={form.desde === 'vence'} onPress={() => set('desde', 'vence')} />
              <Chip label="El día que la completo" active={form.desde === 'completada'} onPress={() => set('desde', 'completada')} />
            </ChipWrap>
            <Muted style={styles.help}>Repetir hasta (opcional)</Muted>
            {dateChips('hasta')}
          </>
        ) : null}

        <Text style={styles.label}>Ocultar hasta (opcional)</Text>
        {dateChips('inicio')}

        <Text style={styles.label}>Proyecto (nota de Obsidian)</Text>
        <TextInput
          value={form.proyecto}
          onChangeText={(v) => set('proyecto', v)}
          placeholder="Bakman Mobile"
          placeholderTextColor={Colors.textFaint}
          style={styles.input}
        />

        <Text style={styles.label}>Etiquetas (coma)</Text>
        <TextInput
          value={form.etiquetas}
          onChangeText={(v) => set('etiquetas', v)}
          placeholder="llamada, urgente"
          placeholderTextColor={Colors.textFaint}
          autoCapitalize="none"
          style={styles.input}
        />

        <Text style={styles.label}>{'Notas (markdown · "- [ ] …" = subtarea)'}</Text>
        <TextInput
          value={form.cuerpo}
          onChangeText={(v) => set('cuerpo', v)}
          multiline
          textAlignVertical="top"
          style={[styles.input, styles.body]}
          placeholder={'Contexto…\n\n- [ ] paso 1\n- [ ] paso 2'}
          placeholderTextColor={Colors.textFaint}
        />

        <Button title="Guardar" icon="save-outline" onPress={save} loading={saving} disabled={!form.titulo.trim()} />
        <Muted style={styles.meta}>
          Creada {task.creada ?? '—'}
          {task.completada ? ` · cerrada ${task.completada}` : ''}
        </Muted>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, gap: Spacing.sm, paddingBottom: 60 },
  card: { gap: Spacing.sm, padding: Spacing.md, marginTop: Spacing.sm },
  label: { color: Colors.textFaint, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', marginTop: Spacing.md },
  titleInput: { color: Colors.text, fontSize: 20, fontWeight: '700', paddingVertical: Spacing.sm },
  input: {
    backgroundColor: Colors.surface,
    color: Colors.text,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    fontSize: 15,
  },
  body: { minHeight: 160, fontFamily: Mono, fontSize: 13 },
  dateRow: { gap: Spacing.sm },
  dateInput: { width: 140 },
  small: { width: 70, textAlign: 'center' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.sm, flexWrap: 'wrap' },
  days: { flexDirection: 'row', gap: 6, marginTop: Spacing.sm },
  day: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  dayOn: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  dayText: { color: Colors.textMuted, fontWeight: '700' },
  help: { marginTop: Spacing.sm },
  sub: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: 4 },
  subText: { color: Colors.text, fontSize: 15, flex: 1 },
  strike: { textDecorationLine: 'line-through', color: Colors.textFaint },
  meta: { textAlign: 'center', marginTop: Spacing.md, fontSize: 12 },
});
