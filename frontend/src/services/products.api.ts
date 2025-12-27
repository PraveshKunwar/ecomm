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
  createProduct: async (data: ProductCreate, imageFile?: File): Promise<Product> => {
    const formData = new FormData();
    
    formData.append("name", data.name);
    if (data.description) {
      formData.append("description", data.description);
    }
    formData.append("price", data.price.toString());
    if (data.sku) {
      formData.append("sku", data.sku);
    }
    formData.append("stock_quantity", data.stock_quantity.toString());
    if (data.category_id) {
      formData.append("category_id", String(data.category_id));
    }
    formData.append("is_active", (data.is_active ?? true).toString());
    
    if (imageFile) {
      formData.append("image", imageFile);
    }
    
    const response = await productsApi.post<Product>("/products", formData);
    return response.data;
  },

  updateProduct: async (id: string | number, data: ProductUpdate, imageFile?: File): Promise<Product> => {
    const formData = new FormData();
    
    if (data.name !== undefined) {
      formData.append("name", data.name);
    }
    if (data.description !== undefined) {
      formData.append("description", data.description || "");
    }
    if (data.price !== undefined) {
      formData.append("price", data.price.toString());
    }
    if (data.sku !== undefined) {
      formData.append("sku", data.sku);
    }
    if (data.stock_quantity !== undefined) {
      formData.append("stock_quantity", data.stock_quantity.toString());
    }
    if (data.category_id !== undefined) {
      formData.append("category_id", data.category_id ? String(data.category_id) : "");
    }
    if (data.is_active !== undefined) {
      formData.append("is_active", data.is_active.toString());
    }
    
    if (imageFile) {
      formData.append("image", imageFile);
    }
    
    const response = await productsApi.put<Product>(`/products/${id}`, formData);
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
