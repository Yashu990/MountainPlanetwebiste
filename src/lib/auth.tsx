/**
 * Customer login for the website. The session lives in an httpOnly cookie set by the backend,
 * so nothing secret is stored in the browser's JavaScript-readable storage.
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiEnabled } from './api';
import { api, type User } from './apiClient';

interface AuthValue {
  /** false when the website runs without a backend (login is hidden) */
  enabled: boolean;
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (input: { name: string; email: string; password: string; phone?: string }) => Promise<User>;
  logout: () => Promise<void>;
  setUser: (u: User | null) => void;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(apiEnabled);

  const refresh = useCallback(async () => {
    if (!apiEnabled) return;
    try {
      setUser((await api<{ user: User | null }>('/users/me')).user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!apiEnabled) return;
    let alive = true;
    api<{ user: User | null }>('/users/me')
      .then((r) => { if (alive) setUser(r.user); })
      .catch(() => { if (alive) setUser(null); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const login = async (email: string, password: string) => {
    const { user: u } = await api<{ user: User }>('/users/login', { method: 'POST', json: { email, password } });
    setUser(u);
    return u;
  };
  const register = async (input: { name: string; email: string; password: string; phone?: string }) => {
    const { user: u } = await api<{ user: User }>('/users/register', { method: 'POST', json: input });
    setUser(u);
    return u;
  };
  const logout = async () => {
    try { await api('/users/logout', { method: 'POST' }); } finally { setUser(null); }
  };

  return <Ctx.Provider value={{ enabled: apiEnabled, user, loading, login, register, logout, setUser, refresh }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}
