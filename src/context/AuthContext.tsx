import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  confirmPasswordReset as apiConfirmReset,
  getAuthStatus,
  loginAdmin,
  logoutAdmin,
  requestPasswordReset as apiRequestReset,
  setupFirstAdmin as apiSetupFirstAdmin,
} from '../lib/api';
import type { AdminSessionStatus } from '../types';

interface AuthContextValue {
  status: AdminSessionStatus;
  loading: boolean;
  refresh: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  setupFirstAdmin: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<string>;
  confirmPasswordReset: (email: string, code: string, newPassword: string) => Promise<string>;
}

const defaultStatus: AdminSessionStatus = {
  authenticated: false,
  needsSetup: false,
  envManaged: false,
  email: null,
  mode: 'local',
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AdminSessionStatus>(defaultStatus);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const next = await getAuthStatus();
      setStatus(next);
    } catch {
      setStatus(defaultStatus);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await loginAdmin(email, password);
      setStatus((prev) => ({
        ...prev,
        authenticated: true,
        needsSetup: false,
        email: res.email,
      }));
    },
    []
  );

  const setupFirstAdmin = useCallback(async (email: string, password: string) => {
    const res = await apiSetupFirstAdmin(email, password);
    setStatus((prev) => ({
      ...prev,
      authenticated: true,
      needsSetup: false,
      email: res.email,
    }));
  }, []);

  const logout = useCallback(async () => {
    await logoutAdmin();
    setStatus((prev) => ({
      ...prev,
      authenticated: false,
      email: null,
    }));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        status,
        loading,
        refresh,
        login,
        setupFirstAdmin,
        logout,
        requestPasswordReset: apiRequestReset,
        confirmPasswordReset: apiConfirmReset,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return ctx;
}
