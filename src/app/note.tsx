import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { ErrorState, Loading } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { GROUP_LABELS, type VaultNote } from '@/lib/api';
import { NOTE_HTML } from '@/lib/graph-html';
import { useApi } from '@/lib/use-api';

/** Vista previa de una nota del vault; los [[links]] y "Enlazada desde" abren otra nota. */
export default function NoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const note = useApi<{ data: VaultNote }>(`/graph/note?id=${encodeURIComponent(id)}`);
  const web = useRef<WebView>(null);
  const [ready, setReady] = useState(false);
  const n = note.data?.data;

  useEffect(() => {
    if (ready && n) web.current?.injectJavaScript(`window.setNote(${JSON.stringify(n)}); true;`);
  }, [ready, n]);

  const onMessage = (e: WebViewMessageEvent) => {
    const msg = JSON.parse(e.nativeEvent.data);
    if (msg.type === 'ready') setReady(true);
    if (msg.type === 'open') router.push({ pathname: '/note', params: { id: msg.id } });
    if (msg.type === 'url') Linking.openURL(msg.url);
  };

  if (note.loading && !n) return <Loading />;
  if (!n) return <ErrorState message={note.error ?? 'Sin datos'} onRetry={note.reload} />;

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: n.label,
          headerRight: () => (
            <Pressable hitSlop={10} onPress={() => Linking.openURL(n.obsidian_url).catch(() => undefined)}>
              <Ionicons name="open-outline" size={20} color="#a78bfa" />
            </Pressable>
          ),
        }}
      />
      <View style={styles.meta}>
        <View style={[styles.dot, { backgroundColor: n.color }]} />
        <Text style={styles.metaText} numberOfLines={1}>
          {GROUP_LABELS[n.group] ?? n.group}
          {n.tags.length ? `  ·  ${n.tags.map((t) => `#${t}`).join(' ')}` : ''}
        </Text>
      </View>
      <WebView
        ref={web}
        source={{ html: NOTE_HTML }}
        originWhitelist={['*']}
        onMessage={onMessage}
        style={styles.web}
        setSupportMultipleWindows={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  web: { flex: 1, backgroundColor: Colors.background },
  meta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.lg, paddingTop: Spacing.md },
  dot: { width: 10, height: 10, borderRadius: 5 },
  metaText: { color: Colors.textMuted, fontSize: 13, flex: 1 },
});
