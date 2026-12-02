import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { ApiError, normalizeServer, request, type User } from './api';
import { getItem, removeItem, setItem } from './storage';

/** Sin servidor por defecto: cada quien pone el suyo la primera vez (se guarda en el dispositivo). */
export const DEFAULT_SERVER = '';

const KEYS = { server: 'bakman.server', token: 'bakman.token', user: 'bakman.user' };

interface Session {
  ready: boolean;
  server: string;
  token: string | null;
  user: User | null;
  signIn: (server: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Llamada autenticada; si el token caducó o se revocó, cierra la sesión. */
  api: <T>(path: string, options?: { method?: string; body?: unknown }) => Promise<T>;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [server, setServer] = useState(DEFAULT_SERVER);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    (async () => {
      const [savedServer, savedToken, savedUser] = await Promise.all([
        getItem(KEYS.server),
        getItem(KEYS.token),
        getItem(KEYS.user),
      ]);
      if (savedServer) setServer(savedServer);
      setToken(savedToken);
      setUser(savedUser ? JSON.parse(savedUser) : null);
      setReady(true);
    })();
  }, []);

  const clear = useCallback(async () => {
    await Promise.all([removeItem(KEYS.token), removeItem(KEYS.user)]);
    setToken(null);
    setUser(null);
  }, []);

  const signIn = useCallback(async (rawServer: string, email: string, password: string) => {
    const base = normalizeServer(rawServer);
    const result = await request<{ token: string; user: User }>(base, '/auth/token', {
      method: 'POST',
      body: { email: email.trim(), password, device_name: `bakman-mobile (${Platform.OS})` },
    });
    await Promise.all([
      setItem(KEYS.server, base),
      setItem(KEYS.token, result.token),
      setItem(KEYS.user, JSON.stringify(result.user)),
    ]);
    setServer(base);
    setToken(result.token);
    setUser(result.user);
  }, []);

  const signOut = useCallback(async () => {
    // Revocar en el servidor es lo ideal, pero si no hay red igual se cierra la sesión local.
    await request(server, '/auth/token', { method: 'DELETE', token }).catch(() => undefined);
    await clear();
  }, [server, token, clear]);

  const api = useCallback(
    async <T,>(path: string, options: { method?: string; body?: unknown } = {}) => {
      try {
        return await request<T>(server, path, { ...options, token });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          await clear();
        }
        throw error;
      }
    },
    [server, token, clear],
  );

  const value = useMemo(
    () => ({ ready, server, token, user, signIn, signOut, api }),
    [ready, server, token, user, signIn, signOut, api],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession fuera de SessionProvider');
  return session;
}
