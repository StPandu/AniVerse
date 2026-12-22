import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, setCsrf } from '../lib/api';

export interface User { id: string; username: string; email: string; avatar: string | null; emailVerified: boolean; theme?: 'DARK' | 'LIGHT' }
interface Ctx {
  user: User | null;
  loading: boolean;
  login: (b: { email: string; password: string; remember: boolean }) => Promise<void>;
  register: (b: { username: string; email: string; password: string; confirmPassword: string; acceptTerms: boolean }) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}
const AuthCtx = createContext<Ctx | null>(null);

export function AuthProvider({ children, onUser }: { children: ReactNode; onUser?: (u: User | null) => void }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const qc = useQueryClient();

  const apply = useCallback((u: User | null, csrf?: string | null) => {
    setUser(u);
    setCsrf(u ? csrf ?? null : null);
    onUser?.(u);
  }, [onUser]);

  const refresh = useCallback(async () => {
    try {
      const r = await api<{ user: User | null; csrfToken?: string }>('/auth/me');
      apply(r.user, r.csrfToken);
    } catch { apply(null); } finally { setLoading(false); }
  }, [apply]);

  useEffect(() => { refresh(); }, [refresh]);

  const login: Ctx['login'] = async (b) => {
    const r = await api<{ user: User; csrfToken: string }>('/auth/login', { method: 'POST', body: b });
    apply(r.user, r.csrfToken);
    qc.clear();
    await refresh(); // pulls saved theme preference
  };
  const register: Ctx['register'] = async (b) => {
    const r = await api<{ user: User; csrfToken: string }>('/auth/register', { method: 'POST', body: b });
    apply(r.user, r.csrfToken);
    qc.clear();
  };
  const logout = async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    apply(null);
    qc.clear(); // drop every cached private response
  };

  return <AuthCtx.Provider value={{ user, loading, login, register, logout, refresh }}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => {
  const c = useContext(AuthCtx);
  if (!c) throw new Error('useAuth outside AuthProvider');
  return c;
};
