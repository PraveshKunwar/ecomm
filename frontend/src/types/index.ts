export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface User {
  id: string;
  email: string;
  full_name: string;
  is_admin: boolean;
  is_active: boolean;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  sku: string;
  stock_quantity: number;
  category: string;
}

export interface Order {
  id: string;
  user_id: string;
  order_number: string;
  total_amount: number;
  status: OrderStatus;
  items: string[];
}

export interface Category {
  id: number;
  name: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Cart {
  id: string;
  user_id: string;
  items: string[];
  total_amount: number;
}

export interface Payment {
  id: string;
  order_id: string;
  payment_id: string;
  amount: number;
  currency: string;
  method: string;
  status: string;
  transaction_data?: any;
  created_at: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ApiError {
  message: string;
  detail?: string;
  status_code?: number;
}
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

export interface RegisterRequest {
  email: string;
  password: string;
  full_name: string;
}

export interface ProductsQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  category_id?: number;
  is_active?: boolean;
}

export interface ProductCreate {
  name: string;
  description?: string;
  price: number;
  category_id?: number;
  stock_quantity: number;
  sku?: string;
  is_active?: boolean;
}

export type ProductUpdate = Partial<ProductCreate>;
