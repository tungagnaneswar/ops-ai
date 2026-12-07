import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import {
  authApi,
  clearAuthStorage,
  getAccessToken,
  getRefreshToken,
  refreshAccessTokenSingleFlight,
  registerUnauthorizedListener,
  userApi,
} from '../services/api';
import type { LoginRequest, RegisterRequest, UserProfile } from '../types/api';
import { decodeJwtClaims, hasAdminRole, isJwtExpired, normalizeRoles } from '../utils/jwt';

export interface AuthState {
  user: UserProfile | null;
  roles: string[];
  isAuthenticated: boolean;
  isAdmin: boolean;
  isCustomer: boolean;
  isLoading: boolean;
}

export interface AuthContextValue extends AuthState {
  login: (credentials: LoginRequest) => Promise<{ user: UserProfile; roles: string[]; isAdmin: boolean }>;
  register: (payload: RegisterRequest) => Promise<{ message: string }>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function getDefaultRouteForRoles(roles: string[]): string {
  return hasAdminRole(roles) ? '/admin' : '/';
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [roles, setRoles] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const clearSessionState = useCallback(() => {
    clearAuthStorage();
    setUser(null);
    setRoles([]);
  }, []);

  const hydrateFromBackend = useCallback(async (): Promise<void> => {
    let token = getAccessToken();
    const refreshToken = getRefreshToken();

    if ((!token || isJwtExpired(token)) && refreshToken) {
      token = await refreshAccessTokenSingleFlight();
    }

    if (!token || isJwtExpired(token)) {
      clearSessionState();
      return;
    }

    const jwtClaims = decodeJwtClaims(token);
    if (!jwtClaims) {
      clearSessionState();
      return;
    }

    try {
      const profile = await userApi.getProfile();
      const mergedRoles = normalizeRoles([
        ...(jwtClaims.roles ?? []),
        ...(profile.roles ?? []),
      ]);
      setUser({ ...profile, roles: mergedRoles });
      setRoles(mergedRoles);
    } catch {
      clearSessionState();
    }
  }, [clearSessionState]);

  useEffect(() => {
    registerUnauthorizedListener(clearSessionState);
    return () => registerUnauthorizedListener(null);
  }, [clearSessionState]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await hydrateFromBackend();
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [hydrateFromBackend]);

  const login = useCallback(async (credentials: LoginRequest) => {
    const authRes = await authApi.login(credentials);
    const claims = decodeJwtClaims(authRes.token);
    let profile: UserProfile;
    try {
      profile = await userApi.getProfile();
    } catch {
      profile = {
        id: authRes.id,
        username: authRes.username,
        email: authRes.email,
        roles: claims?.roles ?? [],
      };
    }

    const mergedRoles = normalizeRoles([
      ...(claims?.roles ?? []),
      ...(profile.roles ?? []),
    ]);
    const normalizedUser: UserProfile = { ...profile, roles: mergedRoles };
    setUser(normalizedUser);
    setRoles(mergedRoles);

    return {
      user: normalizedUser,
      roles: mergedRoles,
      isAdmin: hasAdminRole(mergedRoles),
    };
  }, []);

  const register = useCallback(async (payload: RegisterRequest) => {
    return authApi.register(payload);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      clearSessionState();
    }
  }, [clearSessionState]);

  const refreshProfile = useCallback(async () => {
    await hydrateFromBackend();
  }, [hydrateFromBackend]);

  const isAuthenticated = Boolean(user && getAccessToken() && !isJwtExpired(getAccessToken(), 0));
  const isAdmin = isAuthenticated && hasAdminRole(roles);
  const isCustomer = isAuthenticated && !isAdmin;

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      roles,
      isAuthenticated,
      isAdmin,
      isCustomer,
      isLoading,
      login,
      register,
      logout,
      refreshProfile,
    }),
    [user, roles, isAuthenticated, isAdmin, isCustomer, isLoading, login, register, logout, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
