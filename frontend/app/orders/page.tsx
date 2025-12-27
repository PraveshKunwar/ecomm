"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ProtectedRoute } from "@/src/components/Layout/ProtectedRoute";
import { MainLayout } from "@/src/components/Layout/MainLayout";
import { OrderCard } from "@/src/components/Orders/OrderCard";
import { OrderStatusBadge } from "@/src/components/Orders/OrderStatusBadge";
import { LoadingSpinner } from "@/src/components/Common/LoadingSpinner";
import { ErrorMessage } from "@/src/components/Common/ErrorMessage";
import { SearchBar } from "@/src/components/Common/SearchBar";
import { ordersService } from "@/src/services/orders.api";
import { Order, OrderStatus, OrdersQueryParams } from "@/src/types";
import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import { Input } from "@/src/components/ui/input";
import { Label } from "@/src/components/ui/label";
import { Badge } from "@/src/components/ui/badge";
import { Separator } from "@/src/components/ui/separator";
import { Download, Filter, X } from "lucide-react";
import { useToast } from "@/src/components/ui/use-toast";

type StatusFilter = OrderStatus | "all";

interface FilterState {
  search: string;
  status: StatusFilter;
  userId: string;
  startDate: string;
  endDate: string;
}

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All Statuses" },
  { value: "pending", label: "Pending" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const NEXT_STATUS_MAP: Record<OrderStatus, OrderStatus | null> = {
  pending: "processing",
  processing: "shipped",
  shipped: "delivered",
  delivered: null,
  cancelled: null,
};

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const pageSize = 12;

  const [filters, setFilters] = useState<FilterState>({
    search: "",
    status: "all",
    userId: "",
    startDate: "",
    endDate: "",
  });

  const [showFilters, setShowFilters] = useState(false);

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [updateLoading, setUpdateLoading] = useState(false);

  const { toast } = useToast();

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params: OrdersQueryParams = {
        limit: 100,
      };

      if (filters.status && filters.status !== "all") {
        params.status = filters.status;
      }

      if (filters.userId && filters.userId.trim() !== "") {
        const userId = filters.userId.trim();

        const uuidRegex =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (uuidRegex.test(userId)) {
          params.user_id = userId;
        }
      }

      const response = await ordersService.getOrders(params);
      setOrders(Array.isArray(response) ? response : []);
      setTotalItems(Array.isArray(response) ? response.length : 0);
    } catch (err: unknown) {
      const error = err as {
        response?: { data?: { detail?: string } };
        message?: string;
      };
      console.error("Failed to fetch orders:", err);
      setError(
        error.response?.data?.detail || error.message || "Failed to load orders"
      );
      toast({
        title: "Error",
        description:
          error.response?.data?.detail ||
          error.message ||
          "Failed to load orders",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [filters.status, filters.userId, toast]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const filteredOrders = useMemo(() => {
    if (!Array.isArray(orders)) {
      return [];
    }
    let result = [...orders];

    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      result = result.filter(
        (order) =>
          order.order_number.toLowerCase().includes(searchLower) ||
          order.id.toLowerCase().includes(searchLower)
      );
    }

    if (filters.startDate) {
      const startDate = new Date(filters.startDate);
      result = result.filter(
        (order) => new Date(order.created_at) >= startDate
      );
    }

    if (filters.endDate) {
      const endDate = new Date(filters.endDate);
      endDate.setHours(23, 59, 59, 999);
      result = result.filter((order) => new Date(order.created_at) <= endDate);
    }

    return result;
  }, [orders, filters.search, filters.startDate, filters.endDate]);

  const paginatedOrders = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredOrders.slice(startIndex, endIndex);
  }, [filteredOrders, currentPage, pageSize]);

  useEffect(() => {
    const totalPages = Math.ceil(filteredOrders.length / pageSize);
    setTotalPages(totalPages);
    setTotalItems(filteredOrders.length);
  }, [filteredOrders, pageSize]);

  const handleSearch = useCallback((query: string) => {
    setFilters((prev) => ({ ...prev, search: query }));
    setCurrentPage(1);
  }, []);

  const handleStatusFilter = (status: StatusFilter) => {
    setFilters((prev) => ({ ...prev, status }));
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setFilters({
      search: "",
      status: "all",
      userId: "",
      startDate: "",
      endDate: "",
    });
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleViewDetails = (order: Order) => {
    setSelectedOrder(order);
    setIsDetailsModalOpen(true);
  };

  const handleUpdateStatus = (order: Order) => {
    setSelectedOrder(order);
    setIsStatusModalOpen(true);
  };

  const confirmUpdateStatus = async (newStatus: OrderStatus) => {
    if (!selectedOrder) return;

    try {
      setUpdateLoading(true);
      await ordersService.updateOrderStatus(selectedOrder.id, {
        status: newStatus,
      });
      toast({
        title: "Success",
        description: "Order status updated successfully",
      });
      setIsStatusModalOpen(false);
      setSelectedOrder(null);
      fetchOrders();
    } catch (err: unknown) {
      const error = err as {
        response?: { data?: { detail?: string } };
        message?: string;
      };
      console.error("Failed to update order status:", err);
      toast({
        title: "Error",
        description:
          error.response?.data?.detail ||
          error.message ||
          "Failed to update order status",
        variant: "destructive",
      });
    } finally {
      setUpdateLoading(false);
    }
  };

  const handleExportOrders = () => {
    const csvContent = generateCSV(filteredOrders);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `orders_${new Date().toISOString().split("T")[0]}.csv`
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({
      title: "Success",
      description: "Orders exported successfully",
    });
  };

  const generateCSV = (orders: Order[]): string => {
    const headers = [
      "Order Number",
      "Date",
      "Status",
      "Total Amount",
      "Payment Method",
      "Payment Status",
      "Shipping Address",
      "Items",
    ];

    const rows = orders.map((order) => [
      order.order_number,
      new Date(order.created_at).toISOString(),
      order.status,
      order.total_amount.toFixed(2),
      order.payment_method || "",
      order.payment_status || "",
      order.shipping_address
        ? `${order.shipping_address.street}, ${order.shipping_address.city}, ${order.shipping_address.state} ${order.shipping_address.postal_code}`
        : "",
      order.items
        ? order.items
            .map((item) => `${item.product_name} x${item.quantity}`)
            .join("; ")
        : "",
    ]);

    return [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
    ].join("\n");
  };

  const activeFiltersCount = [
    filters.status !== "all",
    filters.userId !== "",
    filters.startDate !== "",
    filters.endDate !== "",
  ].filter(Boolean).length;

  return (
    <ProtectedRoute>
      <MainLayout>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="space-y-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Orders</h1>
              <p className="text-muted-foreground mt-1">
                Manage and track all customer orders
              </p>
            </div>
            <Button
              onClick={handleExportOrders}
              disabled={filteredOrders.length === 0}
              variant="outline"
            >
              <Download className="mr-2 h-4 w-4" />
              Export Orders
            </Button>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <SearchBar
                onSearch={handleSearch}
                placeholder="Search by order number..."
                defaultValue={filters.search}
              />
            </div>
            <Button
              variant={
                showFilters || activeFiltersCount > 0 ? "default" : "outline"
              }
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="mr-2 h-4 w-4" />
              Filters
              {activeFiltersCount > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {activeFiltersCount}
                </Badge>
              )}
            </Button>
          </div>

          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold">Filters</h3>
                      {activeFiltersCount > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={clearFilters}
                        >
                          <X className="mr-2 h-4 w-4" />
                          Clear all
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="space-y-2">
                        <Label>Status</Label>
                        <Select
                          value={filters.status}
                          onValueChange={(value) =>
                            handleStatusFilter(value as StatusFilter)
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {STATUS_OPTIONS.map((option) => (
                              <SelectItem
                                key={option.value}
                                value={option.value}
                              >
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>User ID</Label>
                        <Input
                          type="text"
                          value={filters.userId}
                          onChange={(e) =>
                            setFilters((prev) => ({
                              ...prev,
                              userId: e.target.value,
                            }))
                          }
                          placeholder="Filter by user ID"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Start Date</Label>
                        <Input
                          type="date"
                          value={filters.startDate}
                          onChange={(e) =>
                            setFilters((prev) => ({
                              ...prev,
                              startDate: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>End Date</Label>
                        <Input
                          type="date"
                          value={filters.endDate}
                          onChange={(e) =>
                            setFilters((prev) => ({
                              ...prev,
                              endDate: e.target.value,
                            }))
                          }
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex flex-wrap gap-2">
            {STATUS_OPTIONS.map((option) => (
              <Button
                key={option.value}
                variant={
                  filters.status === option.value ? "default" : "outline"
                }
                size="sm"
                onClick={() => handleStatusFilter(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>

          <div className="text-sm text-muted-foreground">
            Showing {filteredOrders.length} of {totalItems} orders
          </div>

          {error && <ErrorMessage message={error} onRetry={fetchOrders} />}

          {loading ? (
            <div className="flex justify-center items-center py-16">
              <LoadingSpinner />
            </div>
          ) : filteredOrders.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-16">
                  <p className="text-muted-foreground">
                    {filters.search || filters.status !== "all"
                      ? "Try adjusting your search or filter criteria"
                      : "Orders will appear here once customers place them"}
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedOrders.map((order, index) => (
                  <motion.div
                    key={order.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <OrderCard
                      order={order}
                      onUpdateStatus={handleUpdateStatus}
                      onViewDetails={handleViewDetails}
                      isUpdating={
                        updateLoading && selectedOrder?.id === order.id
                      }
                    />
                  </motion.div>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2">
                  <Button
                    variant="outline"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>
                  <span className="px-4 py-2 text-sm text-muted-foreground">
                    Page {currentPage} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}

          <Dialog
            open={isDetailsModalOpen}
            onOpenChange={setIsDetailsModalOpen}
          >
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Order Details</DialogTitle>
                <DialogDescription>
                  Order #{selectedOrder?.order_number}
                </DialogDescription>
              </DialogHeader>
              {selectedOrder && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b">
                    <div>
                      <p className="font-semibold">
                        {selectedOrder.order_number}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Placed on{" "}
                        {new Date(selectedOrder.created_at).toLocaleDateString(
                          "en-US",
                          {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                      </p>
                    </div>
                    <OrderStatusBadge status={selectedOrder.status} />
                  </div>

                  <div>
                    <h4 className="font-medium mb-3">Items</h4>
                    <div className="space-y-3">
                      {selectedOrder.items?.map((item, index) => (
                        <div
                          key={item.id || index}
                          className="flex items-center justify-between py-2 border-b last:border-0"
                        >
                          <div>
                            <p className="font-medium">{item.product_name}</p>
                            <p className="text-sm text-muted-foreground">
                              Quantity: {item.quantity} ×{" "}
                              {formatCurrency(item.unit_price)}
                            </p>
                          </div>
                          <p className="font-medium">
                            {formatCurrency(item.quantity * item.unit_price)}
                          </p>
                        </div>
                      ))}
                    </div>
                    <Separator className="my-4" />
                    <div className="flex justify-between font-bold">
                      <span>Total</span>
                      <span>{formatCurrency(selectedOrder.total_amount)}</span>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium mb-2">Shipping Address</h4>
                    {selectedOrder.shipping_address ? (
                      <div className="text-sm text-muted-foreground">
                        <p>{selectedOrder.shipping_address.street}</p>
                        <p>
                          {selectedOrder.shipping_address.city},{" "}
                          {selectedOrder.shipping_address.state}{" "}
                          {selectedOrder.shipping_address.postal_code}
                        </p>
                        <p>{selectedOrder.shipping_address.country}</p>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No address provided
                      </p>
                    )}
                  </div>

                  <div>
                    <h4 className="font-medium mb-2">Payment</h4>
                    <div className="text-sm space-y-1">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Method:</span>
                        <span className="capitalize">
                          {selectedOrder.payment_method || "N/A"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Status:</span>
                        <Badge
                          variant={
                            selectedOrder.payment_status === "paid"
                              ? "default"
                              : selectedOrder.payment_status === "failed"
                              ? "destructive"
                              : "secondary"
                          }
                        >
                          {selectedOrder.payment_status || "Pending"}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>

          <Dialog open={isStatusModalOpen} onOpenChange={setIsStatusModalOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Update Order Status</DialogTitle>
                <DialogDescription>
                  Order: {selectedOrder?.order_number}
                </DialogDescription>
              </DialogHeader>
              {selectedOrder && (
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">
                      Current status:
                    </p>
                    <OrderStatusBadge status={selectedOrder.status} size="sm" />
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm font-medium">Select new status:</p>
                    {(
                      [
                        "pending",
                        "processing",
                        "shipped",
                        "delivered",
                        "cancelled",
                      ] as OrderStatus[]
                    ).map((status) => (
                      <Button
                        key={status}
                        variant={
                          status === selectedOrder.status
                            ? "secondary"
                            : "outline"
                        }
                        className="w-full justify-start"
                        onClick={() => confirmUpdateStatus(status)}
                        disabled={
                          updateLoading || status === selectedOrder.status
                        }
                      >
                        <OrderStatusBadge status={status} size="sm" />
                        {NEXT_STATUS_MAP[selectedOrder.status] === status && (
                          <span className="ml-2 text-xs text-muted-foreground">
                            (recommended)
                          </span>
                        )}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </motion.div>
      </MainLayout>
    </ProtectedRoute>
  );
}
