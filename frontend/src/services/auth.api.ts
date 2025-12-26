import { authApi } from "./api.client";
import {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  User,
} from "@/src/types";
import { ACCESS_TOKEN, REFRESH_TOKEN } from "@/src/utils/constants";

export const authService = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const response = await authApi.post<LoginResponse>("/auth/login", {
      email,
      password,
    } as LoginRequest);
    localStorage.setItem(ACCESS_TOKEN, response.data.access_token);
    if (response.data.refresh_token) {
      localStorage.setItem(REFRESH_TOKEN, response.data.refresh_token);
    }
    return response.data;
  },

  logout: async (): Promise<void> => {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN);
    if (refreshToken) {
      try {
        await authApi.post("/auth/logout", { refresh_token: refreshToken });
      } catch (error) {
        console.error("logout error:", error);
      }
    }
    localStorage.removeItem(ACCESS_TOKEN);
    localStorage.removeItem(REFRESH_TOKEN);
  },

  refreshToken: async (): Promise<LoginResponse> => {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN);
    if (!refreshToken) {
      throw new Error("no refresh token available");
    }
    const response = await authApi.post<LoginResponse>("/auth/refresh", {
      refresh_token: refreshToken,
    });
    localStorage.setItem(ACCESS_TOKEN, response.data.access_token);
    if (response.data.refresh_token) {
      localStorage.setItem(REFRESH_TOKEN, response.data.refresh_token);
    }
    return response.data;
  },

  getCurrentUser: async (): Promise<User> => {
    const response = await authApi.get<User>("/users/me");
    return response.data;
  },

  updateProfile: async (data: Partial<User>): Promise<User> => {
    const response = await authApi.patch<User>("/users/me", data);
    return response.data;
  },
};
