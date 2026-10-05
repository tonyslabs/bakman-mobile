import { FlatList, RefreshControl, StyleSheet } from 'react-native';

import { JobRow } from '@/components/job-row';
import { Separator } from '@/components/separator';
import { ErrorState, InlineError, Loading, Muted } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import type { Job } from '@/lib/api';
import { useApi } from '@/lib/use-api';

export default function JobsScreen() {
  const { data, error, loading, refreshing, refresh, reload } = useApi<{ data: Job[] }>('/jobs', 30000);

  if (loading && !data) return <Loading />;
  if (!data) return <ErrorState message={error ?? 'Sin datos'} onRetry={reload} />;

  return (
    <FlatList
      data={data.data}
      keyExtractor={(job) => String(job.id)}
      renderItem={({ item }) => <JobRow job={item} />}
      ItemSeparatorComponent={Separator}
      ListHeaderComponent={error ? <InlineError message={error} /> : null}
      ListEmptyComponent={<Muted style={styles.empty}>No hay jobs configurados.</Muted>}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={Colors.accent} />
      }
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingVertical: Spacing.sm },
  empty: { textAlign: 'center', padding: Spacing.xl },
});
