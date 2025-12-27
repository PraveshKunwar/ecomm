"use client";

import { OrderStatus } from "@/src/types";

interface OrderStatusBadgeProps {
  status: OrderStatus;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const getStatusStyles = (status: OrderStatus): string => {
  switch (status) {
    case "pending":
      return "bg-yellow-100 text-yellow-800 border-yellow-300";
    case "processing":
      return "bg-blue-100 text-blue-800 border-blue-300";
    case "shipped":
      return "bg-purple-100 text-purple-800 border-purple-300";
    case "delivered":
      return "bg-green-100 text-green-800 border-green-300";
    case "cancelled":
      return "bg-red-100 text-red-800 border-red-300";
    default:
      return "bg-gray-100 text-gray-800 border-gray-300";
  }
};

const getStatusLabel = (status: OrderStatus): string => {
  switch (status) {
    case "pending":
      return "pending";
    case "processing":
      return "processing";
    case "shipped":
      return "shipped";
    case "delivered":
      return "delivered";
    case "cancelled":
      return "cancelled";
    default:
      return status;
  }
};

const getSizeStyles = (size: "sm" | "md" | "lg"): string => {
  switch (size) {
    case "sm":
      return "px-2 py-0.5 text-xs";
    case "md":
      return "px-2.5 py-1 text-sm";
    case "lg":
      return "px-3 py-1.5 text-base";
    default:
      return "px-2.5 py-1 text-sm";
  }
};

export const OrderStatusBadge = ({
  status,
  size = "md",
  className = "",
}: OrderStatusBadgeProps) => {
  const statusStyles = getStatusStyles(status);
  const sizeStyles = getSizeStyles(size);
  const label = getStatusLabel(status);

  return (
    <span
      className={`inline-flex items-center font-medium border rounded-full ${statusStyles} ${sizeStyles} ${className}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
          status === "pending"
            ? "bg-yellow-500"
            : status === "processing"
            ? "bg-blue-500"
            : status === "shipped"
            ? "bg-purple-500"
            : status === "delivered"
            ? "bg-green-500"
            : status === "cancelled"
            ? "bg-red-500"
            : "bg-gray-500"
        }`}
      />
      {label}
    </span>
  );
};

export default OrderStatusBadge;
