import axios, { AxiosInstance, InternalAxiosRequestConfig } from "axios";
import {
  AUTH_SERVICE_URL,
  PRODUCTS_SERVICE_URL,
  ORDERS_SERVICE_URL,
  ACCESS_TOKEN,
} from "../utils/constants";

export const authApi: AxiosInstance = axios.create({
  baseURL: AUTH_SERVICE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export const productsApi: AxiosInstance = axios.create({
  baseURL: PRODUCTS_SERVICE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export const ordersApi: AxiosInstance = axios.create({
  baseURL: ORDERS_SERVICE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

const attachTokenInterceptor = (config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem(ACCESS_TOKEN);
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData && config.headers) {
    delete config.headers["Content-Type"];
  }
  console.log(`[API Request] ${config.method?.toUpperCase()}`);
  return config;
};

const handleErrorInterceptor = (error: unknown) => {
  const axiosError = error as {
    response?: {
      status?: number;
      data?: unknown;
    };
    config?: {
      url?: string;
      method?: string;
      params?: unknown;
    };
  };

  if (axiosError.response?.status === 401) {
    localStorage.removeItem(ACCESS_TOKEN);
    window.location.href = "/login";
  }

  console.error(
    `[API Error] ${axiosError.response?.status || "Unknown"} ${
      axiosError.config?.url || "Unknown URL"
    }`,
    {
      data: axiosError.response?.data,
      params: axiosError.config?.params,
      method: axiosError.config?.method,
    }
  );
  return Promise.reject(error);
};

[authApi, productsApi, ordersApi].forEach((instance) => {
  instance.interceptors.request.use(attachTokenInterceptor);
  instance.interceptors.response.use(
    (response) => response,
    handleErrorInterceptor
  );
});
