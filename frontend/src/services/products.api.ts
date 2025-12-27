import { productsApi } from "./api.client";
import {
  Product,
  PaginatedResponse,
  ProductsQueryParams,
  ProductCreate,
  ProductUpdate,
  Category,
} from "@/src/types";

export const productsService = {
  getProducts: async (
    params?: ProductsQueryParams
  ): Promise<PaginatedResponse<Product>> => {
    const response = await productsApi.get<PaginatedResponse<Product>>(
      "/products",
      {
        params,
      }
    );
    return response.data;
  },
  getProduct: async (id: string | number): Promise<Product> => {
    const response = await productsApi.get<Product>(`/products/${id}`);
    return response.data;
  },
  createProduct: async (data: ProductCreate): Promise<Product> => {
    const response = await productsApi.post<Product>("/products", data);
    return response.data;
  },

  updateProduct: async (id: string | number, data: ProductUpdate): Promise<Product> => {
    const response = await productsApi.put<Product>(`/products/${id}`, data);
    return response.data;
  },

  deleteProduct: async (id: string | number): Promise<void> => {
    await productsApi.delete(`/products/${id}`);
  },

  getCategories: async (): Promise<Category[]> => {
    const response = await productsApi.get<Category[]>("/categories");
    return response.data;
  },

  reserveInventory: async (
    productId: string | number,
    quantity: number,
    orderId: string
  ): Promise<void> => {
    await productsApi.post(`/inventory/${productId}/reserve`, {
      quantity,
      order_id: orderId,
    });
  },

  releaseInventory: async (
    productId: string | number,
    quantity: number,
    orderId: string
  ): Promise<void> => {
    await productsApi.post(`/inventory/${productId}/release`, {
      quantity,
      order_id: orderId,
    });
  },
};
