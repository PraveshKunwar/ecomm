export const AUTH_SERVICE_URL =
  process.env.NODE_ENV == "development" ? "http://localhost:8000/" : "";
export const ORDERS_SERVICE_URL =
  process.env.NODE_ENV == "development" ? "http://localhost:8001/" : "";
export const PRODUCTS_SERVICE_URL =
  process.env.NODE_ENV == "development" ? "http://localhost:8002/" : "";

export const ACCESS_TOKEN = "access_token";
export const REFRESH_TOKEN = "refresh_token";
export const USER_KEY = "user";

export const ORDER_STATUSES = {
  PENDING: "pending",
  PROCESSING: "processing",
  SHIPPED: "shipped",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
} as const;

export const PAYMENT_STATUSES = {
  PENDING: "pending",
  PROCESSING: "processing",
  COMPLETED: "completed",
  FAILED: "failed",
  REFUNDED: "refunded",
} as const;

export const PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
