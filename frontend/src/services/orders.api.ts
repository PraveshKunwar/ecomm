import { ordersApi } from "./api.client";
import {
  Order,
  Cart,
  Payment,
  OrdersQueryParams,
  OrderStatusUpdate,
} from "@/src/types";

export interface CreateOrderRequest {
  cart_id: string;
  shipping_address: {
    street: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
  };
  payment_method: string;
}

export interface AddToCartRequest {
  product_id: string;
  quantity: number;
}

export const ordersService = {
  getOrders: async (params?: OrdersQueryParams): Promise<Order[]> => {
    const response = await ordersApi.get<Order[]>("/orders", {
      params,
    });
    return response.data;
  },

  getCart: async (cartId: string): Promise<Cart> => {
    const response = await ordersApi.get<Cart>(`/carts/${cartId}`);
    return response.data;
  },

  clearCart: async (cartId: string): Promise<void> => {
    await ordersApi.delete(`/carts/${cartId}`);
  },

  addToCart: async (
    cartId: string,
    productId: string,
    quantity: number
  ): Promise<Cart> => {
    const response = await ordersApi.post<Cart>(`/carts/${cartId}/items`, {
      product_id: productId,
      quantity,
    });
    return response.data;
  },

  removeFromCart: async (cartId: string, itemId: string): Promise<Cart> => {
    const response = await ordersApi.delete<Cart>(
      `/carts/${cartId}/items/${itemId}`
    );
    return response.data;
  },

  createOrder: async (data: CreateOrderRequest): Promise<Order> => {
    const response = await ordersApi.post<Order>("/orders", data);
    return response.data;
  },

  getOrder: async (orderId: string): Promise<Order> => {
    const response = await ordersApi.get<Order>(`/orders/${orderId}`);
    return response.data;
  },

  updateOrderStatus: async (
    orderId: string,
    data: OrderStatusUpdate
  ): Promise<Order> => {
    const response = await ordersApi.patch<Order>(`/orders/${orderId}`, data);
    return response.data;
  },

  getUserOrders: async (userId: string): Promise<Order[]> => {
    const response = await ordersApi.get<Order[]>(
      `/orders/users/${userId}/orders`
    );
    return response.data;
  },

  processPayment: async (orderId: string): Promise<Payment> => {
    const response = await ordersApi.post<Payment>(
      `/payments/${orderId}/process`
    );
    return response.data;
  },

  getPaymentStatus: async (orderId: string): Promise<Payment> => {
    const response = await ordersApi.get<Payment>(
      `/payments/${orderId}/status`
    );
    return response.data;
  },
};
