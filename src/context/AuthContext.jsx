import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as authApi from '../api/auth.js';

const AuthContext = createContext(null);

function getStoredUser() {
  try {
    const raw = localStorage.getItem('study-desk:current-user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(getStoredUser);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('study-desk:token');
    if (!token) {
      setLoading(false);
      return;
    }

    authApi.getMe()
      .then((data) => {
        setCurrentUser(data.user);
        localStorage.setItem('study-desk:current-user', JSON.stringify(data.user));
      })
      .catch(() => {
        localStorage.removeItem('study-desk:token');
        localStorage.removeItem('study-desk:current-user');
        setCurrentUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (username, password) => {
    const data = await authApi.login(username, password);
    localStorage.setItem('study-desk:token', data.token);
    localStorage.setItem('study-desk:current-user', JSON.stringify(data.user));
    setCurrentUser(data.user);
  }, []);

  const register = useCallback(async (username, password, name) => {
    const data = await authApi.register(username, password, name);
    localStorage.setItem('study-desk:token', data.token);
    localStorage.setItem('study-desk:current-user', JSON.stringify(data.user));
    setCurrentUser(data.user);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('study-desk:token');
    localStorage.removeItem('study-desk:current-user');
    setCurrentUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ currentUser, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
