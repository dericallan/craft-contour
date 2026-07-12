"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { ApiError, apiFetch } from "../api-client";
import { clearCartSessionId, peekCartSessionId } from "../cart-session";
import type { TokenResponse, User } from "../types";

const REFRESH_TOKEN_KEY = "cc_refresh_token";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string) => Promise<void>;
  logout: () => Promise<void>;
  authFetch: <T>(path: string, init?: RequestInit) => Promise<T>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const applyTokens = useCallback((tokens: TokenResponse) => {
    setAccessToken(tokens.access_token);
    setRefreshToken(tokens.refresh_token);
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token);
  }, []);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setRefreshToken(null);
    setUser(null);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  }, []);

  const fetchCurrentUser = useCallback(
    (token: string) => apiFetch<User>("/auth/me", { headers: { Authorization: `Bearer ${token}` } }),
    [],
  );

  const refresh = useCallback(async (): Promise<string | null> => {
    const storedRefreshToken = refreshToken ?? localStorage.getItem(REFRESH_TOKEN_KEY);
    if (!storedRefreshToken) return null;

    try {
      const tokens = await apiFetch<TokenResponse>("/auth/refresh", {
        method: "POST",
        body: JSON.stringify({ refresh_token: storedRefreshToken }),
      });
      applyTokens(tokens);
      return tokens.access_token;
    } catch {
      clearSession();
      return null;
    }
  }, [refreshToken, applyTokens, clearSession]);

  useEffect(() => {
    (async () => {
      const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
      if (!storedRefreshToken) {
        setIsLoading(false);
        return;
      }
      const token = await refresh();
      if (token) {
        try {
          setUser(await fetchCurrentUser(token));
        } catch {
          clearSession();
        }
      }
      setIsLoading(false);
    })();
    // Runs once on mount to restore a session from a stored refresh token.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const tokens = await apiFetch<TokenResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      applyTokens(tokens);
      setUser(await fetchCurrentUser(tokens.access_token));

      const guestSessionId = peekCartSessionId();
      if (guestSessionId) {
        try {
          await apiFetch("/cart/merge", {
            method: "POST",
            headers: { Authorization: `Bearer ${tokens.access_token}` },
            body: JSON.stringify({ session_id: guestSessionId }),
          });
          clearCartSessionId();
        } catch {
          // Best-effort merge; a stale/already-merged session_id shouldn't block login.
        }
      }
    },
    [applyTokens, fetchCurrentUser],
  );

  const register = useCallback(
    async (email: string, password: string, fullName: string) => {
      await apiFetch("/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, password, full_name: fullName }),
      });
      await login(email, password);
    },
    [login],
  );

  const logout = useCallback(async () => {
    const storedRefreshToken = refreshToken ?? localStorage.getItem(REFRESH_TOKEN_KEY);
    if (storedRefreshToken && accessToken) {
      try {
        await apiFetch("/auth/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
          body: JSON.stringify({ refresh_token: storedRefreshToken }),
        });
      } catch {
        // Best-effort server-side revoke; local session clears regardless.
      }
    }
    clearSession();
  }, [accessToken, refreshToken, clearSession]);

  const authFetch = useCallback(
    async <T,>(path: string, init?: RequestInit): Promise<T> => {
      const attempt = (token: string | null) =>
        apiFetch<T>(path, {
          ...init,
          headers: {
            ...init?.headers,
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });

      try {
        return await attempt(accessToken);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          const newToken = await refresh();
          if (newToken) return attempt(newToken);
        }
        throw error;
      }
    },
    [accessToken, refresh],
  );

  const value = useMemo(
    () => ({ user, isLoading, login, register, logout, authFetch }),
    [user, isLoading, login, register, logout, authFetch],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
