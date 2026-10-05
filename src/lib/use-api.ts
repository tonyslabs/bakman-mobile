import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { useSession } from './session';

/**
 * GET con estado de carga, error y pull-to-refresh. Recarga al volver a la
 * pantalla, y cada `pollMs` mientras esté enfocada (útil con runs en curso).
 */
export function useApi<T>(path: string, pollMs?: number) {
  const { api } = useSession();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(0);

  const load = useCallback(
    async (mode: 'initial' | 'refresh' | 'silent' = 'silent') => {
      const id = ++latest.current;
      if (mode === 'refresh') setRefreshing(true);
      try {
        const result = await api<T>(path);
        if (id === latest.current) {
          setData(result);
          setError(null);
        }
      } catch (e) {
        if (id === latest.current) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (id === latest.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [api, path],
  );

  useFocusEffect(
    useCallback(() => {
      load('silent');
      if (!pollMs) return;
      const timer = setInterval(() => load('silent'), pollMs);
      return () => clearInterval(timer);
    }, [load, pollMs]),
  );

  return { data, error, loading, refreshing, refresh: () => load('refresh'), reload: () => load('silent') };
}
