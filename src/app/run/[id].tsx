import { Stack, useLocalSearchParams } from 'expo-router';
import { useRef } from 'react';
import { RefreshControl, ScrollView, StyleSheet } from 'react-native';

import { ErrorState, InlineError, Loading, Muted } from '@/components/ui';
import { Text } from '@/components/text';
import { Colors, Mono, Spacing } from '@/constants/theme';
import type { RunLog } from '@/lib/api';
import { bytes } from '@/lib/format';
import { useApi } from '@/lib/use-api';

/** Final del log de un run de script (hasta 128 KB). */
export default function RunLogScreen() {
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  const { data, error, loading, refreshing, refresh, reload } = useApi<{ data: RunLog }>(
    `/runs/${id}/log?bytes=131072`,
  );
  const scroll = useRef<ScrollView>(null);

  if (loading && !data) return <Loading />;
  if (!data) return <ErrorState message={error ?? 'Sin datos'} onRetry={reload} />;

  const log = data.data;

  return (
    <ScrollView
      ref={scroll}
      contentContainerStyle={styles.content}
      onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={Colors.accent} />
      }>
      <Stack.Screen options={{ title: title ? `Log · ${title}` : `Log #${id}` }} />
      {error ? <InlineError message={error} /> : null}
      <Muted style={styles.meta}>
        Run #{log.run_id} · {bytes(log.size_bytes)}
        {log.truncated ? ' · mostrando solo el final' : ''}
      </Muted>
      <ScrollView horizontal>
        <Text style={styles.log} selectable>
          {log.content || '(vacío)'}
        </Text>
      </ScrollView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md },
  meta: { marginBottom: Spacing.sm },
  log: { color: Colors.text, fontFamily: Mono, fontSize: 11, lineHeight: 16 },
});
