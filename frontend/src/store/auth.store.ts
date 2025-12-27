import { User } from "@/src/types";
import { ACCESS_TOKEN, REFRESH_TOKEN, USER_KEY } from "@/src/utils/constants";

const isBrowser = typeof window !== "undefined";

export const authStore = {
  saveToken: (accessToken: string, refreshToken: string): void => {
    if (!isBrowser) return;
    localStorage.setItem(ACCESS_TOKEN, accessToken);
    localStorage.setItem(REFRESH_TOKEN, refreshToken);
  },

  getAccessToken: (): string | null => {
    if (!isBrowser) return null;
    return localStorage.getItem(ACCESS_TOKEN);
  },

  getRefreshToken: (): string | null => {
    if (!isBrowser) return null;
    return localStorage.getItem(REFRESH_TOKEN);
  },

  removeTokens: (): void => {
    if (!isBrowser) return;
    localStorage.removeItem(ACCESS_TOKEN);
    localStorage.removeItem(REFRESH_TOKEN);
    localStorage.removeItem(USER_KEY);
  },

  setUser: (user: User): void => {
    if (!isBrowser) return;
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  getUser: (): User | null => {
    if (!isBrowser) return null;
    const userStr = localStorage.getItem(USER_KEY);
    if (!userStr) return null;
    try {
      return JSON.parse(userStr) as User;
    } catch {
      return null;
    }
  },

  isAuthenticated: (): boolean => {
    if (!isBrowser) return false;
    const token = localStorage.getItem(ACCESS_TOKEN);
    return token !== null && token !== "";
  },
};
