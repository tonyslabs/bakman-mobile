import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { Chip, ChipRow } from '@/components/chips';
import { ErrorState, Loading, Muted } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { GROUP_LABELS, type GraphData } from '@/lib/api';
import { GRAPH_HTML } from '@/lib/graph-html';
import { useApi } from '@/lib/use-api';

interface Selection {
  id: string;
  backlinks: number;
  neighbors: number;
}

export default function GraphScreen() {
  const [opts, setOpts] = useState({ tags: false, no_resueltas: true, huerfanas: true });
  const query = `?tags=${+opts.tags}&no_resueltas=${+opts.no_resueltas}&huerfanas=${+opts.huerfanas}`;
  const graph = useApi<GraphData>(`/graph${query}`);
  const web = useRef<WebView>(null);
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState<Selection | null>(null);
  const [local, setLocal] = useState(0);
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const [q, setQ] = useState('');
  const [showGroups, setShowGroups] = useState(false);

  const data = graph.data;
  const colors = useMemo(() => Object.fromEntries((data?.meta.grupos ?? []).map((g) => [g.group, g.color])), [data]);
  const run = (js: string) => web.current?.injectJavaScript(`${js}; true;`);

  // Datos nuevos (o el WebView recién listo): se le pasan al grafo. Solo cuando cambia el JSON, no en cada poll.
  const payload = useMemo(() => (data ? JSON.stringify(data.data) : null), [data]);
  useEffect(() => {
    if (ready && payload) run(`window.setGraph(${payload}, ${JSON.stringify(colors)})`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, payload]);

  const onMessage = (e: WebViewMessageEvent) => {
    const msg = JSON.parse(e.nativeEvent.data);
    if (msg.type === 'ready') setReady(true);
    if (msg.type === 'select') setSelected(msg.id ? { id: msg.id, backlinks: msg.backlinks, neighbors: msg.neighbors } : null);
  };

  const search = () => {
    const term = q.trim().toLowerCase();
    if (!term || !data) return;
    const nodes = data.data.nodes;
    const hit = nodes.find((n) => n.label.toLowerCase() === term) ?? nodes.find((n) => n.label.toLowerCase().includes(term));
    if (hit) run(`window.focusNode(${JSON.stringify(hit.id)})`);
  };

  const toggleGroup = (g: string) => {
    const next = { ...hidden, [g]: !hidden[g] };
    setHidden(next);
    run(`window.setHidden(${JSON.stringify(next)})`);
  };

  const changeLocal = (d: number) => {
    setLocal(d);
    run(`window.setLocal(${d})`);
  };

  if (graph.loading && !data) return <Loading />;
  if (!data) return <ErrorState message={graph.error ?? 'Sin datos'} onRetry={graph.reload} />;

  const node = selected ? data.data.nodes.find((n) => n.id === selected.id) : null;

  return (
    <View style={styles.screen}>
      <WebView
        ref={web}
        source={{ html: GRAPH_HTML }}
        originWhitelist={['*']}
        onMessage={onMessage}
        style={styles.web}
        javaScriptEnabled
        setSupportMultipleWindows={false}
      />

      <View style={styles.top} pointerEvents="box-none">
        <View style={styles.searchRow}>
          <Ionicons name="search" size={16} color={Colors.textFaint} />
          <TextInput
            value={q}
            onChangeText={setQ}
            onSubmitEditing={search}
            placeholder={`Buscar entre ${data.meta.notas} notas…`}
            placeholderTextColor={Colors.textFaint}
            style={styles.search}
            returnKeyType="search"
          />
          <Pressable hitSlop={8} onPress={() => run('window.fit()')}>
            <Ionicons name="scan-outline" size={20} color={Colors.textMuted} />
          </Pressable>
          <Pressable hitSlop={8} onPress={() => setShowGroups((v) => !v)}>
            <Ionicons name="options-outline" size={20} color={showGroups ? Colors.accent : Colors.textMuted} />
          </Pressable>
        </View>
        {showGroups ? (
          <View style={styles.panel}>
            <ChipRow>
              <Chip label="Etiquetas" active={opts.tags} onPress={() => setOpts({ ...opts, tags: !opts.tags })} />
              <Chip label="No resueltas" active={opts.no_resueltas} onPress={() => setOpts({ ...opts, no_resueltas: !opts.no_resueltas })} />
              <Chip label="Huérfanas" active={opts.huerfanas} onPress={() => setOpts({ ...opts, huerfanas: !opts.huerfanas })} />
            </ChipRow>
            <View style={styles.groups}>
              {data.meta.grupos.map((g) => (
                <Pressable key={g.group} style={[styles.group, hidden[g.group] && { opacity: 0.35 }]} onPress={() => toggleGroup(g.group)}>
                  <View style={[styles.dot, { backgroundColor: g.color }]} />
                  <Text style={styles.groupText} numberOfLines={1}>
                    {GROUP_LABELS[g.group] ?? g.group}
                  </Text>
                  <Text style={styles.groupCount}>{g.count}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </View>

      {selected && node ? (
        <View style={styles.sheet}>
          <View style={styles.sheetHead}>
            <View style={[styles.dot, { backgroundColor: colors[node.group] ?? Colors.info }]} />
            <Text style={styles.sheetTitle} numberOfLines={2}>
              {node.label}
            </Text>
          </View>
          <Muted>
            {node.type === 'note'
              ? `${GROUP_LABELS[node.group] ?? node.group} · ${selected.neighbors} conexiones · ${selected.backlinks} entrantes`
              : node.type === 'unresolved'
                ? `Nota sin crear · ${selected.backlinks} la enlazan`
                : `Etiqueta · ${selected.neighbors} notas`}
          </Muted>
          <View style={styles.actions}>
            {node.type === 'note' ? (
              <Chip label="Ver nota" active color={Colors.accent} onPress={() => router.push({ pathname: '/note', params: { id: node.id } })} />
            ) : null}
            <Chip label="Local 1" active={local === 1} onPress={() => changeLocal(local === 1 ? 0 : 1)} />
            <Chip label="Local 2" active={local === 2} onPress={() => changeLocal(local === 2 ? 0 : 2)} />
          </View>
        </View>
      ) : null}
      {graph.error ? <Muted style={styles.error}>{graph.error}</Muted> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  web: { flex: 1, backgroundColor: Colors.background },
  top: { position: 'absolute', top: Spacing.md, left: Spacing.md, right: Spacing.md, gap: Spacing.sm },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface + 'ee',
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
  },
  search: { flex: 1, color: Colors.text, paddingVertical: 10, fontSize: 15 },
  panel: {
    backgroundColor: Colors.surface + 'f2',
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  groups: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: Spacing.md, gap: Spacing.sm },
  group: { flexDirection: 'row', alignItems: 'center', gap: 6, width: '47%' },
  groupText: { color: Colors.textMuted, fontSize: 13, flex: 1 },
  groupCount: { color: Colors.textFaint, fontSize: 12 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  sheet: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    bottom: Spacing.md,
    backgroundColor: Colors.surface + 'f5',
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: 6,
  },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  sheetTitle: { color: Colors.text, fontSize: 17, fontWeight: '700', flex: 1 },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm, flexWrap: 'wrap' },
  error: { position: 'absolute', bottom: 4, alignSelf: 'center', color: Colors.warning },
});
