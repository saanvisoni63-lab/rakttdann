import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { authApi, tokenStore } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [donor, setDonor] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!tokenStore.get()) {
      setUser(null);
      setDonor(null);
      setLoading(false);
      return null;
    }
    try {
      const { data } = await authApi.me();
      setUser(data.user);
      setDonor(data.donor);
      return data.user;
    } catch {
      tokenStore.clear();
      setUser(null);
      setDonor(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async (credentials) => {
    const { data } = await authApi.login(credentials);
    tokenStore.set(data.token);
    setUser(data.user);
    setDonor(data.donor);
    toast.success(data.message);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const { data } = await authApi.register(payload);
    tokenStore.set(data.token);
    setUser(data.user);
    setDonor(data.donor);
    toast.success(data.message);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Logging out locally still succeeds even if the API call fails.
    }
    tokenStore.clear();
    setUser(null);
    setDonor(null);
    toast.success('You have been logged out.');
  }, []);

  const value = useMemo(
    () => ({
      user,
      donor,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      isDonor: user?.role === 'donor',
      login,
      register,
      logout,
      refresh,
      setUser,
      setDonor,
    }),
    [user, donor, loading, login, register, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
};
