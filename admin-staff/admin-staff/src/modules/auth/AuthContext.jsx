import React, { createContext, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginApi, getProfileApi, initAuthGetter } from '../../services/authApi.js';

const AuthContext = createContext(null);

const STORAGE_KEY = 'cinema_admin_staff_auth';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    // Kết nối AuthContext với axios để mọi request kèm Authorization header
    initAuthGetter(() => ({ token }));
  }, [token]);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setToken(parsed.token || null);
        const u = parsed.user || null;
        const normalizedUser = u
          ? {
              ...u,
              cinemaId:
                u.cinemaId || u.theaterId || u.theater || (u.cinema && (u.cinema._id || u.cinema.id)) || null
            }
          : null;
        setUser(normalizedUser);
        // persist normalization once
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: parsed.token || null, user: normalizedUser }));
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setLoading(false);
  }, []);

  const saveAuth = (nextToken, nextUser) => {
    const normalizedUser = nextUser
      ? {
          ...nextUser,
          cinemaId:
            nextUser.cinemaId ||
            nextUser.theaterId ||
            nextUser.theater ||
            (nextUser.cinema && (nextUser.cinema._id || nextUser.cinema.id)) ||
            null
        }
      : null;
    setToken(nextToken);
    setUser(normalizedUser);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: nextToken, user: normalizedUser }));
  };

  const clearAuth = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  const login = async (email, password) => {
    const data = await loginApi({ email, password });
    const nextToken = data?.token;
    const nextUser = data?.user;
    if (!nextToken || !nextUser) {
      throw new Error('Invalid login response');
    }
    saveAuth(nextToken, nextUser);

    if (nextUser.role === 'admin') {
      navigate('/admin/dashboard', { replace: true });
    } else if (nextUser.role === 'staff') {
      navigate('/staff/dashboard', { replace: true });
    } else {
      navigate('/staff/dashboard', { replace: true });
    }
  };

  const logout = () => {
    clearAuth();
    navigate('/login', { replace: true });
  };

  const refreshProfile = async () => {
    if (!token) return;
    const profile = await getProfileApi();
    if (profile) {
      saveAuth(token, profile);
    }
  };

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    refreshProfile
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
