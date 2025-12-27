"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { ProtectedRoute } from "@/src/components/Layout/ProtectedRoute";
import { MainLayout } from "@/src/components/Layout/MainLayout";
import { LoadingSpinner } from "@/src/components/Common/LoadingSpinner";
import { ErrorMessage } from "@/src/components/Common/ErrorMessage";
import { OrderStatusBadge } from "@/src/components/Orders/OrderStatusBadge";
import { productsService } from "@/src/services/products.api";
import { ordersService } from "@/src/services/orders.api";
import { Product, Order } from "@/src/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { Button } from "@/src/components/ui/button";
import { Badge } from "@/src/components/ui/badge";
import { Skeleton } from "@/src/components/ui/skeleton";
import {
  ShoppingCart,
  DollarSign,
  Package,
  AlertTriangle,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";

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

const StatCard = ({
  title,
  value,
  icon: Icon,
  variant = "default",
  highlight = false,
}: {
  title: string;
  value: string;
  icon: React.ElementType;
  variant?: "default" | "secondary" | "destructive";
  highlight?: boolean;
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card
        className={highlight ? "border-yellow-500 ring-1 ring-yellow-500" : ""}
      >
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {title}
          </CardTitle>
          <div
            className={`p-2 rounded-lg ${
              variant === "destructive"
                ? "bg-destructive/10 text-destructive"
                : variant === "secondary"
                ? "bg-secondary"
                : "bg-primary/10 text-primary"
            }`}
          >
            <Icon className="h-4 w-4" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{value}</div>
        </CardContent>
      </Card>
    </motion.div>
  );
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
      console.error("Failed to fetch dashboard data:", err);
      setError(
        err.response?.data?.detail || err.message || "Failed to load dashboard"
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
      <MainLayout>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="space-y-8"
        >
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground mt-1">
              Overview of your store performance
            </p>
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-16">
              <LoadingSpinner size="lg" />
            </div>
          ) : error ? (
            <ErrorMessage message={error} onRetry={fetchDashboardData} />
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  title="Total Orders"
                  value={stats.totalOrders.toString()}
                  icon={ShoppingCart}
                />
                <StatCard
                  title="Total Revenue"
                  value={formatCurrency(stats.totalRevenue)}
                  icon={DollarSign}
                />
                <StatCard
                  title="Total Products"
                  value={stats.totalProducts.toString()}
                  icon={Package}
                />
                <StatCard
                  title="Low Stock Items"
                  value={stats.lowStockItems.toString()}
                  icon={AlertTriangle}
                  variant="destructive"
                  highlight={stats.lowStockItems > 0}
                />
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Orders Over Time</CardTitle>
                    <CardDescription>Last 7 days</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {ordersByDate.length > 0 ? (
                      <div className="space-y-3">
                        {ordersByDate.map((data, index) => (
                          <motion.div
                            key={data.date}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="flex items-center gap-3"
                          >
                            <span className="w-16 text-sm text-muted-foreground">
                              {data.date}
                            </span>
                            <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{
                                  width: `${
                                    (data.count / maxOrderCount) * 100
                                  }%`,
                                }}
                                transition={{
                                  delay: index * 0.1 + 0.3,
                                  duration: 0.5,
                                }}
                                className="h-full bg-primary rounded-full"
                              />
                            </div>
                            <span className="w-8 text-sm font-medium text-right">
                              {data.count}
                            </span>
                          </motion.div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No order data available
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Revenue by Day</CardTitle>
                    <CardDescription>Last 7 days</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {ordersByDate.length > 0 ? (
                      <div className="space-y-3">
                        {ordersByDate.map((data, index) => (
                          <motion.div
                            key={data.date}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="flex items-center gap-3"
                          >
                            <span className="w-16 text-sm text-muted-foreground">
                              {data.date}
                            </span>
                            <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{
                                  width: `${
                                    (data.revenue / maxRevenue) * 100
                                  }%`,
                                }}
                                transition={{
                                  delay: index * 0.1 + 0.3,
                                  duration: 0.5,
                                }}
                                className="h-full bg-green-500 rounded-full"
                              />
                            </div>
                            <span className="w-20 text-sm font-medium text-right">
                              {formatCurrency(data.revenue)}
                            </span>
                          </motion.div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No revenue data available
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Orders</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {recentOrders.length > 0 ? (
                        recentOrders.map((order, index) => (
                          <motion.div
                            key={order.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors"
                          >
                            <div>
                              <p className="font-medium">
                                {order.order_number}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {formatDate(order.created_at)}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-medium">
                                {formatCurrency(order.total_amount)}
                              </p>
                              <OrderStatusBadge
                                status={order.status}
                                size="sm"
                              />
                            </div>
                          </motion.div>
                        ))
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          No recent orders
                        </p>
                      )}
                    </div>
                    <div className="mt-4 pt-4 border-t">
                      <Button variant="ghost" asChild className="w-full">
                        <Link href="/orders">View all orders →</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Top Products</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {topProducts.length > 0 ? (
                        topProducts.map((product, index) => (
                          <motion.div
                            key={product.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors"
                          >
                            <Badge
                              variant="outline"
                              className="h-6 w-6 rounded-full flex items-center justify-center"
                            >
                              {index + 1}
                            </Badge>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">
                                {product.name}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                Stock: {product.stock_quantity}
                              </p>
                            </div>
                            <p className="font-medium">
                              {formatCurrency(product.price)}
                            </p>
                          </motion.div>
                        ))
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          No products
                        </p>
                      )}
                    </div>
                    <div className="mt-4 pt-4 border-t">
                      <Button variant="ghost" asChild className="w-full">
                        <Link href="/products">View all products →</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </motion.div>
      </MainLayout>
    </ProtectedRoute>
  );
}
