export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export interface User {
  id: string;
  email: string;
  full_name: string;
  is_admin: boolean;
  is_active: boolean;
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  alt_text?: string;
  is_primary: boolean;
  display_order: number;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  sku: string;
  stock_quantity: number;
  reserved_quantity?: number;
  available_quantity?: number;
  category?: { id: string; name: string } | null;
  category_id?: string | null;
  images?: ProductImage[];
}

export interface ShippingAddress {
  street: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
}

export interface Order {
  id: string;
  user_id: string;
  order_number: string;
  total_amount: number;
  status: OrderStatus;
  shipping_address: ShippingAddress;
  payment_method: string;
  payment_status: PaymentStatus;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
}

export interface OrdersQueryParams {
  skip?: number;
  limit?: number;
  status?: OrderStatus;
  user_id?: string;
  search?: string;
  start_date?: string;
  end_date?: string;
}

export interface OrderStatusUpdate {
  status?: OrderStatus;
  payment_status?: PaymentStatus;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Cart {
  id: string;
  user_id?: string;
  session_id?: string;
  items: Array<{
    product_id: string;
    quantity: number;
    unit_price?: number;
    product_name?: string;
  }>;
  total_amount: number;
  created_at?: string;
  updated_at?: string;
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
  skip?: number;
  limit?: number;
  search?: string;
  category_id?: string;
  is_active?: boolean;
}

export interface ProductCreate {
  name: string;
  description?: string;
  price: number;
  category_id?: string;
  stock_quantity: number;
  sku?: string;
  is_active?: boolean;
}

export type ProductUpdate = Partial<ProductCreate>;
