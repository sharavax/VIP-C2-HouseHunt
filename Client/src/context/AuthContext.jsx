import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import api from '../services/api';

const STORAGE_KEY = 'househunt.auth';
const AuthContext = createContext(null);

const readStoredSession = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || null;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
};

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readStoredSession);

  const saveSession = useCallback((payload) => {
    const nextSession = {
      token: payload.token,
      user: payload.user,
    };

    setSession(nextSession);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
    return nextSession;
  }, []);

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/users/login', credentials);
    return saveSession(data);
  }, [saveSession]);

  const register = useCallback(async (formData) => {
    const { data } = await api.post('/users/register', formData);
    return saveSession(data);
  }, [saveSession]);

  const updateSessionUser = useCallback((user) => {
    const nextSession = { ...session, user };
    setSession(nextSession);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
  }, [session]);

  const subscribe = useCallback(async () => {
    const { data } = await api.post('/users/me/subscribe');
    updateSessionUser(data.user);
    return data.user;
  }, [updateSessionUser]);

  const logout = useCallback(() => {
    setSession(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const value = useMemo(
    () => ({
      token: session?.token || null,
      user: session?.user || null,
      isAuthenticated: Boolean(session?.token),
      login,
      register,
      logout,
      updateSessionUser,
      subscribe,
    }),
    [session, login, register, logout, updateSessionUser, subscribe]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
};
