import { useState, useEffect, useCallback } from "react";
import { productsService } from "@/src/services/products.api";
import {
  Product,
  PaginatedResponse,
  ProductsQueryParams,
  ProductCreate,
  ProductUpdate,
} from "@/src/types";

export const useProducts = (params?: ProductsQueryParams) => {
  const [data, setData] = useState<PaginatedResponse<Product> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await productsService.getProducts(params);
      setData(response);
    } catch (err: any) {
      setError(
        err.response?.data?.message || err.message || "failed to fetch products"
      );
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  return {
    data,
    loading,
    error,
    refetch: fetchProducts,
  };
};

export const useProduct = (id: number | string) => {
  const [data, setData] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProduct = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await productsService.getProduct(Number(id));
      setData(response);
    } catch (err: any) {
      setError(
        err.response?.data?.message || err.message || "failed to fetch product"
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      fetchProduct();
    }
  }, [fetchProduct, id]);

  return {
    data,
    loading,
    error,
    refetch: fetchProduct,
  };
};
export const useCreateProduct = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const createProduct = async (
    productData: ProductCreate
  ): Promise<Product | null> => {
    try {
      setLoading(true);
      setError(null);
      setSuccess(false);
      const product = await productsService.createProduct(productData);
      setSuccess(true);
      return product;
    } catch (err: any) {
      setError(
        err.response?.data?.message || err.message || "failed to create product"
      );
      return null;
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setError(null);
    setSuccess(false);
  };

  return {
    createProduct,
    loading,
    error,
    success,
    reset,
  };
};

export const useUpdateProduct = (id: number | string) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const updateProduct = async (
    productData: ProductUpdate
  ): Promise<Product | null> => {
    try {
      setLoading(true);
      setError(null);
      setSuccess(false);
      const product = await productsService.updateProduct(
        Number(id),
        productData
      );
      setSuccess(true);
      return product;
    } catch (err: any) {
      setError(
        err.response?.data?.message || err.message || "failed to update product"
      );
      return null;
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setError(null);
    setSuccess(false);
  };

  return {
    updateProduct,
    loading,
    error,
    success,
    reset,
  };
};

export const useDeleteProduct = (id: number | string) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const deleteProduct = async (): Promise<boolean> => {
    try {
      setLoading(true);
      setError(null);
      setSuccess(false);
      await productsService.deleteProduct(Number(id));
      setSuccess(true);
      return true;
    } catch (err: any) {
      setError(
        err.response?.data?.message || err.message || "failed to delete product"
      );
      return false;
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setError(null);
    setSuccess(false);
  };

  return {
    deleteProduct,
    loading,
    error,
    success,
    reset,
  };
};
