import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { RunRow } from '@/components/run-row';
import { Separator } from '@/components/separator';
import { Card, ErrorState, InlineError, Loading, Muted, Pill, SectionTitle, Stat } from '@/components/ui';
import { Text } from '@/components/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { Attention, Dashboard } from '@/lib/api';
import { bytes, dateTime, relative } from '@/lib/format';
import { useApi } from '@/lib/use-api';

const ATTENTION: Record<
  Attention['kind'],
  { label: string; glyph: string; tone: 'danger' | 'orange' | 'warning' }
> = {
  failed: { label: 'fallo', glyph: '✕', tone: 'danger' },
  stuck: { label: 'colgado', glyph: '!', tone: 'orange' },
  overdue: { label: 'atrasado', glyph: '!', tone: 'warning' },
};

export default function DashboardScreen() {
  const { data, error, loading, refreshing, refresh, reload } = useApi<{ data: Dashboard }>(
    '/dashboard',
    30000,
  );

  if (loading && !data) return <Loading />;
  if (!data) return <ErrorState message={error ?? 'Sin datos'} onRetry={reload} />;

  const d = data.data;
  const ok = d.status === 'ok';
  const used = d.storage.total && d.storage.free !== null ? d.storage.total - d.storage.free : null;
  const usedPct = used !== null && d.storage.total ? used / d.storage.total : null;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={Colors.accent} />
      }>
      {error ? <InlineError message={error} /> : null}

      <View style={styles.grid}>
        <Stat
          label="Estado"
          value={
            ok
              ? 'Todo en orden'
              : `${d.attention.length} ${d.attention.length === 1 ? 'requiere' : 'requieren'} atención`
          }
          color={ok ? Colors.success : Colors.warning}
          hint={`${d.jobs.enabled} de ${d.jobs.total} jobs activos`}
        />
        <Stat
          label="Últimas 24 h"
          value={String(d.runs_24h.success + d.runs_24h.failed)}
          hint={`${d.runs_24h.success} éxitos · ${d.runs_24h.failed} ${d.runs_24h.failed === 1 ? 'fallo' : 'fallos'}`}
        />
        <Stat
          label="Último backup BD"
          value={
            d.last_db_backup ? relative(d.last_db_backup.finished_at ?? d.last_db_backup.started_at) : '—'
          }
          hint={
            d.last_db_backup
              ? `${d.last_db_backup.job?.name} · ${bytes(d.last_db_backup.size_bytes)}`
              : 'Ninguno'
          }
        />
        <Card style={styles.disk}>
          <Muted style={styles.diskLabel}>{d.storage.label ?? 'Disco externo'}</Muted>
          {usedPct !== null ? (
            <>
              <Text style={styles.diskValue}>
                {Math.round(usedPct * 100)}% <Text style={styles.diskUnit}>usado</Text>
              </Text>
              <View style={styles.bar}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${Math.round(usedPct * 100)}%`,
                      backgroundColor: usedPct > 0.85 ? Colors.danger : Colors.accent,
                    },
                  ]}
                />
              </View>
              <Muted numberOfLines={1}>
                {bytes(d.storage.free)} libres de {bytes(d.storage.total)}
              </Muted>
            </>
          ) : (
            <Text style={[styles.diskValue, { color: Colors.textFaint }]}>Sin montar</Text>
          )}
        </Card>
      </View>

      <SectionTitle>Requiere atención</SectionTitle>
      {d.attention.length === 0 ? (
        <Card>
          <View style={styles.okRow}>
            <Ionicons name="checkmark-circle" size={18} color={Colors.success} />
            <Muted>Sin jobs fallidos, atrasados ni colgados.</Muted>
          </View>
        </Card>
      ) : (
        <View style={styles.list}>
          {d.attention.map((a, i) => (
            <View key={a.job.id}>
              {i > 0 ? <Separator /> : null}
              <Pressable
                onPress={() => router.push({ pathname: '/job/[id]', params: { id: a.job.id } })}
                style={({ pressed }) => [
                  styles.attention,
                  pressed && { backgroundColor: Colors.surfaceRaised },
                ]}>
                <View style={styles.attentionTop}>
                  <Text style={styles.attentionJob}>{a.job.name}</Text>
                  <Pill
                    glyph={ATTENTION[a.kind].glyph}
                    label={ATTENTION[a.kind].label}
                    tone={ATTENTION[a.kind].tone}
                  />
                </View>
                <Muted numberOfLines={3}>{a.text}</Muted>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      <SectionTitle>Próximas ejecuciones</SectionTitle>
      <View style={styles.list}>
        {d.upcoming.length === 0 ? (
          <Muted style={styles.pad}>No hay jobs programados.</Muted>
        ) : (
          d.upcoming.map((u, i) => (
            <View key={`${u.job.id}-${u.at}`}>
              {i > 0 ? <Separator /> : null}
              <View style={styles.upcoming}>
                <Text style={styles.upcomingJob} numberOfLines={1}>
                  {u.job.name}
                </Text>
                <Muted>
                  {dateTime(u.at)} · {relative(u.at)}
                </Muted>
              </View>
            </View>
          ))
        )}
      </View>

      <SectionTitle>Actividad reciente</SectionTitle>
      <View style={styles.list}>
        {d.recent.map((run, i) => (
          <View key={run.id}>
            {i > 0 ? <Separator /> : null}
            <RunRow run={run} showJob />
          </View>
        ))}
      </View>

      <SectionTitle>Inventario</SectionTitle>
      <View style={styles.grid}>
        <Stat
          label="Backups"
          value={bytes(d.storage.backups.bytes)}
          hint={`${d.storage.backups.files} archivos`}
        />
        <Stat label="Logs" value={bytes(d.storage.logs.bytes)} hint={`${d.storage.logs.files} archivos`} />
        <Stat label="Conexiones BD" value={String(d.inventory.connections)} />
        <Stat label="Targets" value={String(d.inventory.targets)} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, paddingBottom: Spacing.xl * 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  disk: { flex: 1, minWidth: '45%', gap: 4, padding: Spacing.md },
  diskLabel: { fontSize: 11, letterSpacing: 0.7, textTransform: 'uppercase' },
  diskValue: { color: Colors.text, fontSize: 22, fontWeight: '600' },
  diskUnit: { color: Colors.textMuted, fontSize: 14, fontWeight: '400' },
  bar: { height: 6, borderRadius: 3, backgroundColor: Colors.surfaceRaised, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
  okRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  list: {
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderColor: Colors.border,
    borderWidth: StyleSheet.hairlineWidth,
  },
  attention: { padding: Spacing.lg, gap: 4, backgroundColor: Colors.surface },
  attentionTop: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm },
  attentionJob: { color: Colors.text, fontWeight: '600', fontSize: 15, flexShrink: 1 },
  upcoming: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.surface,
  },
  upcomingJob: { color: Colors.text, fontSize: 14, flexShrink: 1 },
  pad: { padding: Spacing.lg, backgroundColor: Colors.surface },
});
