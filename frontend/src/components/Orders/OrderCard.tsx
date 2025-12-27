"use client";

import { Order, OrderStatus } from "@/src/types";
import { OrderStatusBadge } from "./OrderStatusBadge";

interface OrderCardProps {
  order: Order;
  onUpdateStatus: (order: Order) => void;
  onViewDetails: (order: Order) => void;
  isUpdating?: boolean;
}

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
};

const formatAddress = (address: Order["shipping_address"]): string => {
  if (!address) return "no address provided";
  return `${address.street}, ${address.city}, ${address.state} ${address.postal_code}, ${address.country}`;
};

export const OrderCard = ({
  order,
  onUpdateStatus,
  onViewDetails,
  isUpdating = false,
}: OrderCardProps) => {
  const handleUpdateStatus = (e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdateStatus(order);
  };

  const handleViewDetails = (e: React.MouseEvent) => {
    e.stopPropagation();
    onViewDetails(order);
  };

  return (
    <div className="border border-gray-200 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow">
      {/* header */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h3 className="font-semibold text-gray-900">
              {order.order_number}
            </h3>
            <OrderStatusBadge status={order.status} size="sm" />
          </div>
          <span className="text-lg font-bold text-gray-900">
            {formatCurrency(order.total_amount)}
          </span>
        </div>
        <p className="text-sm text-gray-500 mt-1">
          {formatDate(order.created_at)}
        </p>
      </div>

      {/* order items */}
      <div className="p-4 border-b border-gray-100">
        <h4 className="text-sm font-medium text-gray-700 mb-2">order items</h4>
        <div className="space-y-2 max-h-32 overflow-y-auto">
          {order.items && order.items.length > 0 ? (
            order.items.map((item, index) => (
              <div
                key={item.id || index}
                className="flex items-center justify-between text-sm"
              >
                <div className="flex items-center gap-2">
                  <span className="text-gray-600">{item.product_name}</span>
                  <span className="text-gray-400">×{item.quantity}</span>
                </div>
                <span className="text-gray-900 font-medium">
                  {formatCurrency(item.unit_price * item.quantity)}
                </span>
              </div>
            ))
          ) : (
            <p className="text-sm text-gray-400">no items</p>
          )}
        </div>
      </div>

      {/* shipping address */}
      <div className="p-4 border-b border-gray-100">
        <h4 className="text-sm font-medium text-gray-700 mb-1">
          shipping address
        </h4>
        <p className="text-sm text-gray-600">
          {formatAddress(order.shipping_address)}
        </p>
      </div>

      {/* payment info */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">payment method</span>
          <span className="text-gray-900 font-medium capitalize">
            {order.payment_method || "n/a"}
          </span>
        </div>
        <div className="flex items-center justify-between text-sm mt-1">
          <span className="text-gray-600">payment status</span>
          <span
            className={`font-medium capitalize ${
              order.payment_status === "paid"
                ? "text-green-600"
                : order.payment_status === "failed"
                ? "text-red-600"
                : order.payment_status === "refunded"
                ? "text-orange-600"
                : "text-yellow-600"
            }`}
          >
            {order.payment_status || "pending"}
          </span>
        </div>
      </div>

      {/* actions */}
      <div className="p-4 flex items-center gap-2">
        <button
          onClick={handleViewDetails}
          className="flex-1 px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
        >
          view details
        </button>
        <button
          onClick={handleUpdateStatus}
          disabled={
            isUpdating ||
            order.status === "delivered" ||
            order.status === "cancelled"
          }
          className="flex-1 px-3 py-2 text-sm font-medium text-white bg-black hover:bg-gray-800 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isUpdating ? "updating..." : "update status"}
        </button>
      </div>
    </div>
  );
};

export default OrderCard;
