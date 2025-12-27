import { User } from "@/src/types";
import { ACCESS_TOKEN, REFRESH_TOKEN, USER_KEY } from "@/src/utils/constants";

export const authStore = {
  saveToken: (accessToken: string, refreshToken: string): void => {
    localStorage.setItem(ACCESS_TOKEN, accessToken);
    localStorage.setItem(REFRESH_TOKEN, refreshToken);
  },

  getAccessToken: (): string | null => {
    return localStorage.getItem(ACCESS_TOKEN);
  },

  getRefreshToken: (): string | null => {
    return localStorage.getItem(REFRESH_TOKEN);
  },

  removeTokens: (): void => {
    localStorage.removeItem(ACCESS_TOKEN);
    localStorage.removeItem(REFRESH_TOKEN);
    localStorage.removeItem(USER_KEY);
  },

  setUser: (user: User): void => {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  getUser: (): User | null => {
    const userStr = localStorage.getItem(USER_KEY);
    if (!userStr) return null;
    try {
      return JSON.parse(userStr) as User;
    } catch {
      return null;
    }
  },

  isAuthenticated: (): boolean => {
    const token = localStorage.getItem(ACCESS_TOKEN);
    return token !== null && token !== "";
  },
};
