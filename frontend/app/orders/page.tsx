"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { ProtectedRoute } from "@/src/components/Layout/ProtectedRoute";
import { OrderCard } from "@/src/components/Orders/OrderCard";
import { OrderStatusBadge } from "@/src/components/Orders/OrderStatusBadge";
import { LoadingSpinner } from "@/src/components/Common/LoadingSpinner";
import SearchBar from "@/src/components/Common/SearchBar";
import { ordersService } from "@/src/services/orders.api";
import { Order, OrderStatus, OrdersQueryParams } from "@/src/types";

type StatusFilter = OrderStatus | "all";

interface FilterState {
  search: string;
  status: StatusFilter;
  userId: string;
  startDate: string;
  endDate: string;
}

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "all statuses" },
  { value: "pending", label: "pending" },
  { value: "processing", label: "processing" },
  { value: "shipped", label: "shipped" },
  { value: "delivered", label: "delivered" },
  { value: "cancelled", label: "cancelled" },
];

const NEXT_STATUS_MAP: Record<OrderStatus, OrderStatus | null> = {
  pending: "processing",
  processing: "shipped",
  shipped: "delivered",
  delivered: null,
  cancelled: null,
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

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params: OrdersQueryParams = {
        limit: 1000,
      };

      if (filters.status !== "all") {
        params.status = filters.status;
      }

      if (filters.userId) {
        params.user_id = filters.userId;
      }

      const response = await ordersService.getOrders(params);
      setOrders(response);
      setTotalItems(response.length);
    } catch (err: unknown) {
      const error = err as {
        response?: { data?: { detail?: string } };
        message?: string;
      };
      console.error("failed to fetch orders:", err);
      setError(
        error.response?.data?.detail || error.message || "failed to load orders"
      );
    } finally {
      setLoading(false);
    }
  }, [filters.status, filters.userId]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const filteredOrders = useMemo(() => {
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

  const handleDateFilter = (type: "startDate" | "endDate", value: string) => {
    setFilters((prev) => ({ ...prev, [type]: value }));
    setCurrentPage(1);
  };

  const handleUserFilter = (userId: string) => {
    setFilters((prev) => ({ ...prev, userId }));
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
      setIsStatusModalOpen(false);
      setSelectedOrder(null);
      fetchOrders();
    } catch (err: unknown) {
      const error = err as {
        response?: { data?: { detail?: string } };
        message?: string;
      };
      console.error("failed to update order status:", err);
      setError(
        error.response?.data?.detail ||
          error.message ||
          "failed to update order status"
      );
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
  };

  const generateCSV = (orders: Order[]): string => {
    const headers = [
      "order number",
      "date",
      "status",
      "total amount",
      "payment method",
      "payment status",
      "shipping address",
      "items",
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
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">orders</h1>
                <p className="mt-1 text-sm text-gray-500">
                  manage and track all customer orders
                </p>
              </div>
              <button
                onClick={handleExportOrders}
                disabled={filteredOrders.length === 0}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg
                  className="w-4 h-4 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
                export orders
              </button>
            </div>
          </div>

          {/* search and filters */}
          <div className="mb-6 space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <SearchBar
                  onSearch={handleSearch}
                  placeholder="search by order number..."
                  defaultValue={filters.search}
                />
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`inline-flex items-center px-4 py-2 border rounded-md text-sm font-medium transition-colors ${
                  showFilters || activeFiltersCount > 0
                    ? "border-black bg-black text-white"
                    : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                <svg
                  className="w-4 h-4 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                  />
                </svg>
                filters
                {activeFiltersCount > 0 && (
                  <span className="ml-2 px-2 py-0.5 text-xs bg-white text-black rounded-full">
                    {activeFiltersCount}
                  </span>
                )}
              </button>
            </div>

            {/* expanded filters */}
            {showFilters && (
              <div className="p-4 bg-white border border-gray-200 rounded-lg">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* status filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      status
                    </label>
                    <select
                      value={filters.status}
                      onChange={(e) =>
                        handleStatusFilter(e.target.value as StatusFilter)
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-black focus:border-black"
                    >
                      {STATUS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* user id filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      user id
                    </label>
                    <input
                      type="text"
                      value={filters.userId}
                      onChange={(e) => handleUserFilter(e.target.value)}
                      placeholder="filter by user id"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-black focus:border-black"
                    />
                  </div>

                  {/* start date filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      start date
                    </label>
                    <input
                      type="date"
                      value={filters.startDate}
                      onChange={(e) =>
                        handleDateFilter("startDate", e.target.value)
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-black focus:border-black"
                    />
                  </div>

                  {/* end date filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      end date
                    </label>
                    <input
                      type="date"
                      value={filters.endDate}
                      onChange={(e) =>
                        handleDateFilter("endDate", e.target.value)
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-black focus:border-black"
                    />
                  </div>
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    onClick={clearFilters}
                    className="text-sm text-gray-600 hover:text-gray-900"
                  >
                    clear all filters
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* status quick filters */}
          <div className="mb-6 flex flex-wrap gap-2">
            {STATUS_OPTIONS.map((option) => (
              <button
                key={option.value}
                onClick={() => handleStatusFilter(option.value)}
                className={`px-3 py-1.5 text-sm rounded-full border transition-colors ${
                  filters.status === option.value
                    ? "border-black bg-black text-white"
                    : "border-gray-300 bg-white text-gray-700 hover:border-gray-400"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {/* orders summary */}
          <div className="mb-6">
            <p className="text-sm text-gray-600">
              showing {filteredOrders.length} of {totalItems} orders
            </p>
          </div>

          {/* error message */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* loading state */}
          {loading ? (
            <div className="flex justify-center items-center py-16">
              <LoadingSpinner />
            </div>
          ) : filteredOrders.length === 0 ? (
            /* empty state */
            <div className="text-center py-16">
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
              <h3 className="mt-4 text-lg font-medium text-gray-900">
                no orders found
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                {filters.search || filters.status !== "all"
                  ? "try adjusting your search or filter criteria"
                  : "orders will appear here once customers place them"}
              </p>
            </div>
          ) : (
            /* orders grid */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginatedOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  onUpdateStatus={handleUpdateStatus}
                  onViewDetails={handleViewDetails}
                  isUpdating={updateLoading && selectedOrder?.id === order.id}
                />
              ))}
            </div>
          )}

          {/* pagination */}
          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-3 py-2 text-sm border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                previous
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((page) => {
                    if (totalPages <= 7) return true;
                    if (page === 1 || page === totalPages) return true;
                    if (Math.abs(page - currentPage) <= 1) return true;
                    return false;
                  })
                  .map((page, index, array) => {
                    const showEllipsis =
                      index > 0 && page - array[index - 1] > 1;
                    return (
                      <span key={page} className="flex items-center">
                        {showEllipsis && (
                          <span className="px-2 text-gray-400">...</span>
                        )}
                        <button
                          onClick={() => handlePageChange(page)}
                          className={`px-3 py-2 text-sm rounded-md ${
                            currentPage === page
                              ? "bg-black text-white"
                              : "border border-gray-300 hover:bg-gray-50"
                          }`}
                        >
                          {page}
                        </button>
                      </span>
                    );
                  })}
              </div>
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-3 py-2 text-sm border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                next
              </button>
            </div>
          )}
        </div>

        {/* order details modal */}
        {isDetailsModalOpen && selectedOrder && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex min-h-screen items-center justify-center p-4">
              <div
                className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
                onClick={() => setIsDetailsModalOpen(false)}
              />
              <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-gray-900">
                      order details
                    </h2>
                    <button
                      onClick={() => setIsDetailsModalOpen(false)}
                      className="text-gray-400 hover:text-gray-600"
                    >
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
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>

                  <div className="space-y-6">
                    {/* order info */}
                    <div className="border-b pb-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold">
                          {selectedOrder.order_number}
                        </h3>
                        <OrderStatusBadge status={selectedOrder.status} />
                      </div>
                      <p className="text-sm text-gray-500">
                        placed on{" "}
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

                    {/* order items */}
                    <div>
                      <h4 className="font-medium mb-3">items</h4>
                      <div className="space-y-3">
                        {selectedOrder.items?.map((item, index) => (
                          <div
                            key={item.id || index}
                            className="flex items-center justify-between py-2 border-b last:border-0"
                          >
                            <div>
                              <p className="font-medium">{item.product_name}</p>
                              <p className="text-sm text-gray-500">
                                quantity: {item.quantity} × $
                                {item.unit_price.toFixed(2)}
                              </p>
                            </div>
                            <p className="font-medium">
                              ${(item.quantity * item.unit_price).toFixed(2)}
                            </p>
                          </div>
                        ))}
                      </div>
                      <div className="flex justify-between mt-4 pt-4 border-t">
                        <span className="font-bold">total</span>
                        <span className="font-bold">
                          ${selectedOrder.total_amount.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    {/* shipping address */}
                    <div>
                      <h4 className="font-medium mb-2">shipping address</h4>
                      {selectedOrder.shipping_address ? (
                        <div className="text-sm text-gray-600">
                          <p>{selectedOrder.shipping_address.street}</p>
                          <p>
                            {selectedOrder.shipping_address.city},{" "}
                            {selectedOrder.shipping_address.state}{" "}
                            {selectedOrder.shipping_address.postal_code}
                          </p>
                          <p>{selectedOrder.shipping_address.country}</p>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-400">
                          no address provided
                        </p>
                      )}
                    </div>

                    {/* payment info */}
                    <div>
                      <h4 className="font-medium mb-2">payment</h4>
                      <div className="text-sm text-gray-600 space-y-1">
                        <p>
                          method:{" "}
                          <span className="capitalize">
                            {selectedOrder.payment_method || "n/a"}
                          </span>
                        </p>
                        <p>
                          status:{" "}
                          <span
                            className={`capitalize font-medium ${
                              selectedOrder.payment_status === "paid"
                                ? "text-green-600"
                                : selectedOrder.payment_status === "failed"
                                ? "text-red-600"
                                : "text-yellow-600"
                            }`}
                          >
                            {selectedOrder.payment_status || "pending"}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex justify-end">
                    <button
                      onClick={() => setIsDetailsModalOpen(false)}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
                    >
                      close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* update status modal */}
        {isStatusModalOpen && selectedOrder && (
          <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex min-h-screen items-center justify-center p-4">
              <div
                className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
                onClick={() => setIsStatusModalOpen(false)}
              />
              <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full">
                <div className="p-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-4">
                    update order status
                  </h2>
                  <p className="text-sm text-gray-600 mb-4">
                    order:{" "}
                    <span className="font-medium">
                      {selectedOrder.order_number}
                    </span>
                  </p>
                  <p className="text-sm text-gray-600 mb-6">
                    current status:{" "}
                    <OrderStatusBadge status={selectedOrder.status} size="sm" />
                  </p>

                  <div className="space-y-2">
                    <p className="text-sm font-medium text-gray-700 mb-2">
                      select new status:
                    </p>
                    {(
                      [
                        "pending",
                        "processing",
                        "shipped",
                        "delivered",
                        "cancelled",
                      ] as OrderStatus[]
                    ).map((status) => (
                      <button
                        key={status}
                        onClick={() => confirmUpdateStatus(status)}
                        disabled={
                          updateLoading || status === selectedOrder.status
                        }
                        className={`w-full px-4 py-3 text-left text-sm rounded-md border transition-colors ${
                          status === selectedOrder.status
                            ? "border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed"
                            : "border-gray-200 hover:border-black hover:bg-gray-50"
                        }`}
                      >
                        <OrderStatusBadge status={status} size="sm" />
                        {NEXT_STATUS_MAP[selectedOrder.status] === status && (
                          <span className="ml-2 text-xs text-gray-500">
                            (recommended)
                          </span>
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="mt-6 flex justify-end gap-3">
                    <button
                      onClick={() => setIsStatusModalOpen(false)}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
                    >
                      cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
