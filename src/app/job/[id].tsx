import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { RunRow } from '@/components/run-row';
import { Separator } from '@/components/separator';
import {
  Button,
  Card,
  ErrorState,
  InlineError,
  Loading,
  Muted,
  RunStatusBadge,
  SectionTitle,
  Tag,
} from '@/components/ui';
import { Text } from '@/components/text';
import { Colors, Mono, Radius, Spacing } from '@/constants/theme';
import type { JobDetail, Paginated, Run } from '@/lib/api';
import { dateTime, duration, relative, TYPE_LABELS } from '@/lib/format';
import { useSession } from '@/lib/session';
import { useApi } from '@/lib/use-api';

export default function JobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { api } = useSession();
  const detail = useApi<{ data: JobDetail }>(`/jobs/${id}`, 10000);

  // La primera página del historial se refresca con el detalle; las demás se agregan al hacer scroll.
  const firstPage = useApi<Paginated<Run>>(`/jobs/${id}/runs`, 10000);
  const [olderRuns, setOlderRuns] = useState<Run[]>([]);
  const [page, setPage] = useState(1);
  const [loadingRuns, setLoadingRuns] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [triggering, setTriggering] = useState(false);

  const lastPage = firstPage.data?.meta.last_page ?? 1;
  const runs = useMemo(() => {
    const first = firstPage.data?.data ?? [];
    const seen = new Set(first.map((r) => r.id));
    return [...first, ...olderRuns.filter((r) => !seen.has(r.id))];
  }, [firstPage.data, olderRuns]);

  const loadMore = async () => {
    if (loadingRuns || page >= lastPage) return;
    setLoadingRuns(true);
    try {
      const result = await api<Paginated<Run>>(`/jobs/${id}/runs?page=${page + 1}`);
      setOlderRuns((prev) => [...prev, ...result.data]);
      setPage(result.meta.current_page);
      setRunError(null);
    } catch (e) {
      setRunError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoadingRuns(false);
    }
  };

  const runNow = async () => {
    setTriggering(true);
    setFeedback(null);
    try {
      const result = await api<{ message: string }>(`/jobs/${id}/run`, { method: 'POST' });
      setFeedback(result.message);
      setTimeout(() => {
        detail.reload();
        firstPage.reload();
      }, 2000);
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : String(e));
    } finally {
      setTriggering(false);
    }
  };

  if (detail.loading && !detail.data) return <Loading />;
  if (!detail.data) return <ErrorState message={detail.error ?? 'Sin datos'} onRetry={detail.reload} />;

  const job = detail.data.data;
  const running = job.last_run?.status === 'running';

  const header = (
    <View style={styles.header}>
      <Stack.Screen options={{ title: job.name }} />
      {detail.error ? <InlineError message={detail.error} /> : null}

      <Card style={styles.card}>
        <View style={styles.tags}>
          <Tag>{TYPE_LABELS[job.type] ?? job.type}</Tag>
          {job.enabled ? <Tag tone="success">activo</Tag> : <Tag>desactivado</Tag>}
          {job.stuck ? <Tag tone="orange">colgado</Tag> : null}
          {job.overdue ? <Tag tone="warning">atrasado</Tag> : null}
        </View>

        <Info label="Último run">
          <View style={styles.inline}>
            <RunStatusBadge status={job.last_run?.status} />
            {job.last_run ? <Muted>{relative(job.last_run.started_at)}</Muted> : null}
          </View>
        </Info>
        <Info
          label="Último éxito"
          value={
            job.last_success
              ? `${dateTime(job.last_success.started_at)} (${relative(job.last_success.started_at)})`
              : '—'
          }
        />
        <Info
          label="Próxima"
          value={job.next_run ? `${dateTime(job.next_run)} (${relative(job.next_run)})` : '—'}
        />
        {job.connection ? (
          <Info label="Conexión" value={`${job.connection}${job.db_name ? ` / ${job.db_name}` : ''}`} />
        ) : null}
        {job.target ? <Info label="Target" value={job.target} /> : null}
        {job.timeout_seconds ? <Info label="Timeout" value={duration(job.timeout_seconds)} /> : null}
        {job.retention_count ? <Info label="Retención" value={`${job.retention_count} archivos`} /> : null}

        <View style={{ gap: 4 }}>
          <Muted>Programación</Muted>
          {job.schedule.map((cron) => (
            <Text key={cron} style={styles.mono}>
              {cron}
            </Text>
          ))}
        </View>

        {job.command ? (
          <View style={{ gap: 4 }}>
            <Muted>Comando</Muted>
            <Text style={[styles.mono, styles.code]} selectable>
              {job.command}
            </Text>
          </View>
        ) : null}
      </Card>

      <View style={{ marginTop: Spacing.lg, gap: Spacing.sm }}>
        <Button
          title={running ? 'Ejecutándose…' : 'Ejecutar ahora'}
          icon="play"
          onPress={runNow}
          loading={triggering}
          disabled={running}
        />
        {feedback ? <Muted style={{ textAlign: 'center' }}>{feedback}</Muted> : null}
      </View>

      <SectionTitle>Historial</SectionTitle>
      {runError || firstPage.error ? <InlineError message={(runError ?? firstPage.error)!} /> : null}
    </View>
  );

  return (
    <FlatList
      data={runs}
      keyExtractor={(run) => String(run.id)}
      renderItem={({ item }) => (
        <RunRow run={{ ...item, job: { id: job.id, name: job.name, type: job.type } }} />
      )}
      ItemSeparatorComponent={Separator}
      ListHeaderComponent={header}
      ListEmptyComponent={
        firstPage.data ? <Muted style={styles.empty}>Sin ejecuciones todavía.</Muted> : null
      }
      ListFooterComponent={
        loadingRuns ? <ActivityIndicator color={Colors.accent} style={{ margin: Spacing.lg }} /> : null
      }
      onEndReached={loadMore}
      onEndReachedThreshold={0.4}
      contentContainerStyle={{ paddingBottom: Spacing.xl * 2 }}
      refreshControl={
        <RefreshControl
          refreshing={detail.refreshing}
          onRefresh={() => {
            detail.refresh();
            firstPage.reload();
            setOlderRuns([]);
            setPage(1);
          }}
          tintColor={Colors.accent}
        />
      }
    />
  );
}

function Info({ label, value, children }: { label: string; value?: string; children?: React.ReactNode }) {
  return (
    <View style={styles.info}>
      <Muted>{label}</Muted>
      {children ?? (
        <Text style={styles.infoValue} numberOfLines={2}>
          {value}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { padding: Spacing.lg, paddingBottom: 0 },
  card: { gap: Spacing.md },
  tags: { flexDirection: 'row', gap: Spacing.sm, flexWrap: 'wrap' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  info: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.lg },
  infoValue: { color: Colors.text, fontSize: 14, flexShrink: 1, textAlign: 'right' },
  mono: { color: Colors.text, fontFamily: Mono, fontSize: 13 },
  code: { backgroundColor: Colors.background, padding: Spacing.sm, borderRadius: Radius.sm },
  empty: { textAlign: 'center', padding: Spacing.xl },
});
