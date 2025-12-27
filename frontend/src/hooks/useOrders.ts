import { useState, useEffect, useCallback } from "react";
import { ordersService } from "@/src/services/orders.api";
import { Order, OrdersQueryParams, OrderStatusUpdate } from "@/src/types";

export const useOrders = (params?: OrdersQueryParams) => {
  const [data, setData] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await ordersService.getOrders(params);
      setData(response);
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        err.message ||
        "failed to fetch orders";
      setError(errorMessage);
      console.error("failed to fetch orders:", err);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  return {
    data,
    loading,
    error,
    refetch: fetchOrders,
  };
};

export const useOrder = (id: string | null) => {
  const [data, setData] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrder = useCallback(async () => {
    if (!id) {
      setData(null);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const response = await ordersService.getOrder(id);
      setData(response);
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        err.message ||
        "failed to fetch order";
      setError(errorMessage);
      console.error("failed to fetch order:", err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      fetchOrder();
    }
  }, [fetchOrder, id]);

  return {
    data,
    loading,
    error,
    refetch: fetchOrder,
  };
};

export const useUpdateOrderStatus = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const updateStatus = async (
    orderId: string,
    data: OrderStatusUpdate
  ): Promise<Order | null> => {
    try {
      setLoading(true);
      setError(null);
      setSuccess(false);
      const order = await ordersService.updateOrderStatus(orderId, data);
      setSuccess(true);
      return order;
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        err.message ||
        "failed to update order status";
      setError(errorMessage);
      console.error("failed to update order status:", err);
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
    updateStatus,
    loading,
    error,
    success,
    reset,
  };
};

export const useUserOrders = (userId: string | null) => {
  const [data, setData] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    if (!userId) {
      setData([]);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const response = await ordersService.getUserOrders(userId);
      setData(response);
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        err.message ||
        "failed to fetch user orders";
      setError(errorMessage);
      console.error("failed to fetch user orders:", err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (userId) {
      fetchOrders();
    }
  }, [fetchOrders, userId]);

  return {
    data,
    loading,
    error,
    refetch: fetchOrders,
  };
};
