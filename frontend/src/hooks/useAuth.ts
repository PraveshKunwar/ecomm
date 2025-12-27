import { useState, useEffect, useCallback, useRef } from "react";
import { User } from "../types";
import { authService } from "../services/auth.api";
import { authStore } from "../store/auth.store";
interface UseAuthReturn {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isLoading: boolean;
  error: string | null;
  isAuthenticated: boolean;
}

export const useAuth = (): UseAuthReturn => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const logoutRef = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    const storedUser = authStore.getUser();
    setUser(storedUser);
    setIsLoading(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      setIsLoading(true);
      await authService.logout();
    } catch (err) {
      console.error("logout error:", err);
    } finally {
      authStore.removeTokens();
      setUser(null);
      setIsLoading(false);
    }
  }, []);

  logoutRef.current = logout;

  const login = useCallback(async (email: string, password: string) => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await authService.login(email, password);
      authStore.saveToken(response.access_token, response.refresh_token || "");
      authStore.setUser(response.user);
      setUser(response.user);
    } catch (err: any) {
      const errorMessage = err.response?.data?.detail || "login failed";
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshAccessToken = useCallback(async () => {
    const refreshToken = authStore.getRefreshToken();
    if (!refreshToken) {
      logoutRef.current?.();
      return;
    }

    try {
      const response = await authService.refreshToken();
      authStore.saveToken(response.access_token, response.refresh_token || "");
    } catch (err) {
      console.error("Token refresh failed:", err);
      logoutRef.current?.();
    }
  }, []);

  const checkTokenExpiration = useCallback(() => {
    const token = authStore.getAccessToken();
    if (!token) return;

    try {
      const parts = token.split(".");
      if (parts.length !== 3) return;

      const payload = JSON.parse(atob(parts[1]));
      const expirationTime = payload.exp * 1000;
      const currentTime = Date.now();
      const timeUntilExpiry = expirationTime - currentTime;

      if (timeUntilExpiry < 5 * 60 * 1000) {
        refreshAccessToken();
      }
    } catch (err) {
      console.error("token parsing error:", err);
    }
  }, [refreshAccessToken]);

  useEffect(() => {
    let cancelled = false;

    const loadUser = async () => {
      if (authStore.isAuthenticated() && !authStore.getUser()) {
        try {
          const currentUser = await authService.getCurrentUser();
          if (!cancelled) {
            authStore.setUser(currentUser);
            setUser(currentUser);
          }
        } catch (err) {
          console.error("failed to load user:", err);
          if (!cancelled) {
            logoutRef.current?.();
          }
        }
      }
    };

    loadUser();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    checkTokenExpiration();
    const interval = setInterval(checkTokenExpiration, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [checkTokenExpiration]);

  return {
    user,
    login,
    logout,
    isLoading,
    error,
    isAuthenticated: authStore.isAuthenticated(),
  };
};
