import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('gamevault_token')));
  useEffect(() => {
    if (!localStorage.getItem('gamevault_token')) return;
    api.get('/auth/me').then(({ data }) => setUser(data)).catch(() => localStorage.removeItem('gamevault_token')).finally(() => setLoading(false));
  }, []);
  const value = useMemo(() => ({
    user, loading,
    async login(credentials) { const { data } = await api.post('/auth/login', credentials); localStorage.setItem('gamevault_token', data.token); setUser(data.user); return data.user; },
    async adminLogin(credentials) { const { data } = await api.post('/auth/admin/login', credentials); localStorage.setItem('gamevault_token', data.token); setUser(data.user); return data.user; },
    async register(details) { const { data } = await api.post('/auth/register', details); localStorage.setItem('gamevault_token', data.token); setUser(data.user); return data.user; },
    logout() { localStorage.removeItem('gamevault_token'); setUser(null); },
    setUser,
  }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() { return useContext(AuthContext); }
