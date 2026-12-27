import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { User, Role } from '../types';
import { api, setTokens, clearTokens, getAccessToken, isAuthenticated } from '../api';

type AuthContextType = {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; fullName: string; phone?: string; clinicName?: string; role?: Role }) => Promise<void>;
  refresh: () => Promise<void>;
  logout: () => void;
  hasRole: (roles: Role | Role[]) => boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const token = getAccessToken();

  const setAuth = (userData: User, tokens: { accessToken: string; refreshToken: string }) => {
    setTokens(tokens);
    setUser(userData);
  };

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    const { user: userData, tokens } = res.data as { user: User; tokens: { accessToken: string; refreshToken: string } };
    setAuth(userData, tokens);
  }, []);

  const register = useCallback(async (data: { email: string; password: string; fullName: string; phone?: string; clinicName?: string; role?: Role }) => {
    const res = await api.post('/auth/register', data);
    const { user: userData, tokens } = res.data as { user: User; tokens: { accessToken: string; refreshToken: string } };
    setAuth(userData, tokens);
  }, []);

  const refresh = useCallback(async () => {
    const refreshToken = localStorage.getItem('dental_lab_refresh_token');
    if (!refreshToken) throw new Error('No refresh token');
    const res = await api.post('/auth/refresh', { refreshToken });
    setTokens(res.data as { accessToken: string; refreshToken: string });
    const me = await api.get('/auth/me');
    setUser((me.data as { user: User }).user);
  }, []);

  const logout = useCallback(() => {
    try {
      api.post('/auth/logout');
    } catch {
      // ignore
    }
    clearTokens();
    setUser(null);
    window.location.href = '/login';
  }, []);

  const hasRole = useCallback((roles: Role | Role[]) => {
    if (!user) return false;
    const allowed = Array.isArray(roles) ? roles : [roles];
    return allowed.includes(user.role);
  }, [user]);

  useEffect(() => {
    let mounted = true;
    async function init() {
      if (token && isAuthenticated()) {
        try {
          const me = await api.get('/auth/me');
          if (mounted) setUser((me.data as { user: User }).user);
        } catch {
          if (mounted) {
            clearTokens();
            setUser(null);
          }
        }
      }
      if (mounted) setIsLoading(false);
    }
    init();
    return () => { mounted = false; };
  }, [token]);

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated: !!user, isLoading, login, register, refresh, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
