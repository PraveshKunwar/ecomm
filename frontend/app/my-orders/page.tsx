"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { motion } from "framer-motion";
import { useSearchParams } from "next/navigation";
import { ProtectedRoute } from "@/src/components/Layout/ProtectedRoute";
import { MainLayout } from "@/src/components/Layout/MainLayout";
import { LoadingSpinner } from "@/src/components/Common/LoadingSpinner";
import { ErrorMessage } from "@/src/components/Common/ErrorMessage";
import { useAuth } from "@/src/hooks/useAuth";
import { ordersService } from "@/src/services/orders.api";
import { Order, OrderStatus } from "@/src/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Button } from "@/src/components/ui/button";
import { Skeleton } from "@/src/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { Package, ShoppingBag, Calendar, MapPin, CreditCard, CheckCircle2 } from "lucide-react";
import { OrderStatusBadge } from "@/src/components/Orders/OrderStatusBadge";
import Link from "next/link";
import { PageHeader } from "@/src/components/Common/PageHeader";
import { EmptyState } from "@/src/components/Common/EmptyState";
import { PaymentStatusBadge } from "@/src/components/Orders/PaymentStatusBadge";
import { cn } from "@/src/lib/utils";

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Left edge of each order card, matching its status badge
const STATUS_EDGE: Record<string, string> = {
  pending: "border-l-warning",
  confirmed: "border-l-info",
  processing: "border-l-info",
  shipped: "border-l-primary",
  delivered: "border-l-success",
  cancelled: "border-l-destructive",
};

function MyOrders() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const fetchOrders = useCallback(async () => {
    if (!user?.id) return;

    try {
      setLoading(true);
      setError(null);
      const response = await ordersService.getUserOrders(user.id);
      setOrders(Array.isArray(response) ? response : []);

      const orderId = searchParams.get("order");
      if (orderId) {
        const order = response.find((o: Order) => o.id === orderId);
        if (order) {
          setSelectedOrder(order);
          setIsDetailsOpen(true);
        }
      }
    } catch (err: unknown) {
      const error = err as { message?: string };
      setError(error.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, [user?.id, searchParams]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleViewDetails = (order: Order) => {
    setSelectedOrder(order);
    setIsDetailsOpen(true);
  };

  return (
    <ProtectedRoute>
      <MainLayout>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="space-y-6"
        >
          <PageHeader
            title="My Orders"
            description="View your order history"
            actions={
              <Button asChild variant="outline">
                <Link href="/store">
                  <ShoppingBag className="h-4 w-4" />
                  Continue Shopping
                </Link>
              </Button>
            }
          />

          {error && <ErrorMessage message={error} onRetry={fetchOrders} />}

          {loading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <Card key={i}>
                  <CardContent className="pt-6">
                    <div className="space-y-4">
                      <Skeleton className="h-6 w-1/4" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-3/4" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : orders.length === 0 ? (
            <EmptyState
              icon={Package}
              title="You haven't placed any orders yet"
              action={
                <Button asChild>
                  <Link href="/store">
                    <ShoppingBag className="h-4 w-4" />
                    Start Shopping
                  </Link>
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              {orders.map((order, index) => (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className={cn("cursor-pointer border-l-4 transition-all hover:-translate-y-0.5 hover:shadow-lg", STATUS_EDGE[order.status])} onClick={() => handleViewDetails(order)}>
                    <CardContent className="pt-6">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-semibold text-lg">{order.order_number}</h3>
                            <OrderStatusBadge status={order.status} />
                          </div>
                          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              {formatDate(order.created_at)}
                            </div>
                            <div className="flex items-center gap-1">
                              <Package className="h-4 w-4" />
                              {order.items?.length || 0} item{(order.items?.length || 0) !== 1 ? "s" : ""}
                            </div>
                            <div className="flex items-center gap-1">
                              <CreditCard className="h-4 w-4" />
                              <span className="capitalize">{order.payment_method?.replace("_", " ") || "N/A"}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <p className="text-2xl font-bold">{formatCurrency(order.total_amount)}</p>
                          <Button variant="outline" size="sm">
                            View Details
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}

          <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              {selectedOrder && (
                <>
                  <DialogHeader>
                    <DialogTitle>Order Details</DialogTitle>
                    <DialogDescription>
                      Order {selectedOrder.order_number}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-6 mt-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-1">Order Status</p>
                        <OrderStatusBadge status={selectedOrder.status} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-1">Payment Status</p>
                        <PaymentStatusBadge status={selectedOrder.payment_status} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-1">Order Date</p>
                        <p className="text-sm">{formatDate(selectedOrder.created_at)}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-1">Total Amount</p>
                        <p className="text-lg font-bold">{formatCurrency(selectedOrder.total_amount)}</p>
                      </div>
                    </div>

                    {selectedOrder.shipping_address && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          Shipping Address
                        </p>
                        <div className="bg-muted p-4 rounded-lg">
                          <p className="text-sm">
                            {selectedOrder.shipping_address.street}
                            <br />
                            {selectedOrder.shipping_address.city}, {selectedOrder.shipping_address.state}{" "}
                            {selectedOrder.shipping_address.postal_code}
                            <br />
                            {selectedOrder.shipping_address.country}
                          </p>
                        </div>
                      </div>
                    )}

                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-3">Order Items</p>
                      <div className="space-y-3">
                        {selectedOrder.items?.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between p-3 bg-muted rounded-lg"
                          >
                            <div>
                              <p className="font-medium">{item.product_name}</p>
                              <p className="text-sm text-muted-foreground">
                                Quantity: {item.quantity} × {formatCurrency(item.unit_price)}
                              </p>
                            </div>
                            <p className="font-semibold">
                              {formatCurrency(item.quantity * item.unit_price)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </DialogContent>
          </Dialog>
        </motion.div>
      </MainLayout>
    </ProtectedRoute>
  );
}

// useSearchParams needs a Suspense boundary for the production build
export default function MyOrdersPage() {
  return (
    <Suspense>
      <MyOrders />
    </Suspense>
  );
}
