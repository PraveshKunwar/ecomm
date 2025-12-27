"use client";

import { useState, useEffect, useCallback } from "react";
import { ProtectedRoute } from "@/src/components/Layout/ProtectedRoute";
import { LoadingSpinner } from "@/src/components/Common/LoadingSpinner";
import { OrderStatusBadge } from "@/src/components/Orders/OrderStatusBadge";
import { productsService } from "@/src/services/products.api";
import { ordersService } from "@/src/services/orders.api";
import { Product, Order, OrderStatus } from "@/src/types";

interface DashboardStats {
  totalOrders: number;
  totalRevenue: number;
  totalProducts: number;
  lowStockItems: number;
}

interface OrdersByDate {
  date: string;
  count: number;
  revenue: number;
}

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalOrders: 0,
    totalRevenue: 0,
    totalProducts: 0,
    lowStockItems: 0,
  });
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [topProducts, setTopProducts] = useState<Product[]>([]);
  const [ordersByDate, setOrdersByDate] = useState<OrdersByDate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [productsResponse, ordersResponse] = await Promise.all([
        productsService.getProducts({ limit: 100 }),
        ordersService.getOrders({ limit: 100 }),
      ]);

      const products = Array.isArray(productsResponse) 
        ? productsResponse 
        : productsResponse.items || [];
      const orders = ordersResponse;

      const totalRevenue = orders.reduce(
        (sum, order) => sum + order.total_amount,
        0
      );
      const lowStockItems = products.filter(
        (p) => p.stock_quantity > 0 && p.stock_quantity <= 10
      ).length;

      setStats({
        totalOrders: orders.length,
        totalRevenue,
        totalProducts: Array.isArray(productsResponse) 
          ? productsResponse.length 
          : productsResponse.total || 0,
        lowStockItems,
      });

      const sortedOrders = [...orders].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      setRecentOrders(sortedOrders.slice(0, 5));

      const sortedProducts = [...products].sort((a, b) => b.price - a.price);
      setTopProducts(sortedProducts.slice(0, 5));

      const dateMap = new Map<string, { count: number; revenue: number }>();
      orders.forEach((order) => {
        const date = new Date(order.created_at).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
        const existing = dateMap.get(date) || { count: 0, revenue: 0 };
        dateMap.set(date, {
          count: existing.count + 1,
          revenue: existing.revenue + order.total_amount,
        });
      });

      const chartData: OrdersByDate[] = Array.from(dateMap.entries())
        .map(([date, data]) => ({ date, ...data }))
        .slice(-7);
      setOrdersByDate(chartData);
    } catch (err: any) {
      console.error("failed to fetch dashboard data:", err);
      setError(
        err.response?.data?.detail || err.message || "failed to load dashboard"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const maxOrderCount = Math.max(...ordersByDate.map((d) => d.count), 1);
  const maxRevenue = Math.max(...ordersByDate.map((d) => d.revenue), 1);

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">dashboard</h1>
            <p className="mt-1 text-sm text-gray-500">
              overview of your store performance
            </p>
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-16">
              <LoadingSpinner />
            </div>
          ) : error ? (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
              <button
                onClick={fetchDashboardData}
                className="mt-2 text-sm text-red-700 underline hover:no-underline"
              >
                try again
              </button>
            </div>
          ) : (
            <>
              {/* stats cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatCard
                  title="total orders"
                  value={stats.totalOrders.toString()}
                  icon={
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                      />
                    </svg>
                  }
                  color="blue"
                />
                <StatCard
                  title="total revenue"
                  value={formatCurrency(stats.totalRevenue)}
                  icon={
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  }
                  color="green"
                />
                <StatCard
                  title="total products"
                  value={stats.totalProducts.toString()}
                  icon={
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                      />
                    </svg>
                  }
                  color="purple"
                />
                <StatCard
                  title="low stock items"
                  value={stats.lowStockItems.toString()}
                  icon={
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                      />
                    </svg>
                  }
                  color="yellow"
                  highlight={stats.lowStockItems > 0}
                />
              </div>

              {/* charts section */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                {/* orders over time */}
                <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    orders over time
                  </h3>
                  {ordersByDate.length > 0 ? (
                    <div className="space-y-3">
                      {ordersByDate.map((data) => (
                        <div
                          key={data.date}
                          className="flex items-center gap-3"
                        >
                          <span className="w-16 text-sm text-gray-600">
                            {data.date}
                          </span>
                          <div className="flex-1 h-6 bg-gray-100 rounded overflow-hidden">
                            <div
                              className="h-full bg-blue-500 rounded"
                              style={{
                                width: `${(data.count / maxOrderCount) * 100}%`,
                              }}
                            />
                          </div>
                          <span className="w-8 text-sm font-medium text-gray-900">
                            {data.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400">
                      no order data available
                    </p>
                  )}
                </div>

                {/* revenue by date */}
                <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    revenue by day
                  </h3>
                  {ordersByDate.length > 0 ? (
                    <div className="space-y-3">
                      {ordersByDate.map((data) => (
                        <div
                          key={data.date}
                          className="flex items-center gap-3"
                        >
                          <span className="w-16 text-sm text-gray-600">
                            {data.date}
                          </span>
                          <div className="flex-1 h-6 bg-gray-100 rounded overflow-hidden">
                            <div
                              className="h-full bg-green-500 rounded"
                              style={{
                                width: `${(data.revenue / maxRevenue) * 100}%`,
                              }}
                            />
                          </div>
                          <span className="w-20 text-sm font-medium text-gray-900 text-right">
                            {formatCurrency(data.revenue)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400">
                      no revenue data available
                    </p>
                  )}
                </div>
              </div>

              {/* recent orders and top products */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* recent orders */}
                <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
                  <div className="p-4 border-b border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-900">
                      recent orders
                    </h3>
                  </div>
                  <div className="divide-y divide-gray-100">
                    {recentOrders.length > 0 ? (
                      recentOrders.map((order) => (
                        <div key={order.id} className="p-4 hover:bg-gray-50">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-medium text-gray-900">
                                {order.order_number}
                              </p>
                              <p className="text-sm text-gray-500">
                                {formatDate(order.created_at)}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-medium text-gray-900">
                                {formatCurrency(order.total_amount)}
                              </p>
                              <OrderStatusBadge
                                status={order.status}
                                size="sm"
                              />
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-4 text-sm text-gray-400">
                        no recent orders
                      </div>
                    )}
                  </div>
                  <div className="p-4 border-t border-gray-100">
                    <a
                      href="/orders"
                      className="text-sm font-medium text-blue-600 hover:text-blue-800"
                    >
                      view all orders →
                    </a>
                  </div>
                </div>

                {/* top products */}
                <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
                  <div className="p-4 border-b border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-900">
                      top products
                    </h3>
                  </div>
                  <div className="divide-y divide-gray-100">
                    {topProducts.length > 0 ? (
                      topProducts.map((product, index) => (
                        <div key={product.id} className="p-4 hover:bg-gray-50">
                          <div className="flex items-center gap-3">
                            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-gray-100 text-sm font-medium text-gray-600">
                              {index + 1}
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-900 truncate">
                                {product.name}
                              </p>
                              <p className="text-sm text-gray-500">
                                stock: {product.stock_quantity}
                              </p>
                            </div>
                            <p className="font-medium text-gray-900">
                              {formatCurrency(product.price)}
                            </p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-4 text-sm text-gray-400">
                        no products
                      </div>
                    )}
                  </div>
                  <div className="p-4 border-t border-gray-100">
                    <a
                      href="/products"
                      className="text-sm font-medium text-blue-600 hover:text-blue-800"
                    >
                      view all products →
                    </a>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}

interface StatCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  color: "blue" | "green" | "purple" | "yellow";
  highlight?: boolean;
}

const StatCard = ({
  title,
  value,
  icon,
  color,
  highlight = false,
}: StatCardProps) => {
  const colorStyles = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    purple: "bg-purple-50 text-purple-600",
    yellow: "bg-yellow-50 text-yellow-600",
  };

  return (
    <div
      className={`bg-white p-6 rounded-lg border shadow-sm ${
        highlight
          ? "border-yellow-400 ring-1 ring-yellow-400"
          : "border-gray-200"
      }`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">{value}</p>
        </div>
        <div className={`p-3 rounded-lg ${colorStyles[color]}`}>{icon}</div>
      </div>
    </div>
  );
};
