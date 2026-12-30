import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import apiClient from '../services/apiClient.js';
import { getApiErrorMessage, getApiFieldErrors } from '../utils/formValidation.js';

const AuthContext = createContext(null);

function responseError(error, fallback) {
  return {
    message: getApiErrorMessage(error, fallback),
    fields: getApiFieldErrors(error),
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await apiClient.get('/auth/me');
      const authenticatedUser = data?.data?.user;
      setUser(authenticatedUser ?? null);
      return authenticatedUser ?? null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setLoading(false);
    };
    window.addEventListener('votepulse:unauthorized', handleUnauthorized);
    refreshUser();
    return () => window.removeEventListener('votepulse:unauthorized', handleUnauthorized);
  }, [refreshUser]);

  const login = useCallback(async (credentials) => {
    try {
      const { data } = await apiClient.post('/auth/login', credentials);
      const authenticatedUser = data?.data?.user;
      if (!data?.success || !authenticatedUser) throw new Error(data?.message || 'Unable to sign in.');
      setUser(authenticatedUser);
      return authenticatedUser;
    } catch (error) {
      throw { ...responseError(error, 'Unable to sign in. Please try again.'), cause: error };
    }
  }, []);

  const register = useCallback(async (details) => {
    try {
      const { data } = await apiClient.post('/auth/register', details);
      const authenticatedUser = data?.data?.user;
      if (!data?.success || !authenticatedUser) throw new Error(data?.message || 'Unable to create your account.');
      setUser(authenticatedUser);
      return authenticatedUser;
    } catch (error) {
      throw { ...responseError(error, 'Unable to create your account. Please try again.'), cause: error };
    }
  }, []);

  const logout = useCallback(async () => {
    await apiClient.post('/auth/logout');
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, register, logout, refreshUser }), [user, loading, login, register, logout, refreshUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
