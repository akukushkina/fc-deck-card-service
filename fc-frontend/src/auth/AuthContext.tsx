import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as client from '../api/client';

interface AuthState {
  /** The signed-in user's username, or null when signed out. */
  userId: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(() => client.getSession()?.username ?? null);

  // Follows the session when it changes elsewhere, for example when a refresh fails.
  useEffect(() => client.onSessionChange((session) => setUserId(session?.username ?? null)), []);

  const login = useCallback(async (email: string, password: string) => {
    await client.login(email, password);
  }, []);

  const logout = useCallback(async () => {
    await client.logout();
  }, []);

  const value = useMemo(() => ({ userId, login, logout }), [userId, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}