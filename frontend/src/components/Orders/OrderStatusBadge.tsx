"use client";

import { OrderStatus } from "@/src/types";
import { Badge } from "@/src/components/ui/badge";
import { cn } from "@/src/lib/utils";

interface OrderStatusBadgeProps {
  status: OrderStatus;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const getStatusVariant = (status: OrderStatus): "default" | "secondary" | "destructive" | "outline" => {
  switch (status) {
    case "pending":
      return "secondary";
    case "processing":
      return "default";
    case "shipped":
      return "outline";
    case "delivered":
      return "default";
    case "cancelled":
      return "destructive";
    default:
      return "outline";
  }
};

const getStatusLabel = (status: OrderStatus): string => {
  switch (status) {
    case "pending":
      return "Pending";
    case "processing":
      return "Processing";
    case "shipped":
      return "Shipped";
    case "delivered":
      return "Delivered";
    case "cancelled":
      return "Cancelled";
    default:
      return status;
  }
};

const getSizeStyles = (size: "sm" | "md" | "lg"): string => {
  switch (size) {
    case "sm":
      return "text-xs px-2 py-0.5";
    case "md":
      return "text-sm px-2.5 py-1";
    case "lg":
      return "text-base px-3 py-1.5";
    default:
      return "text-sm px-2.5 py-1";
  }
};

export const OrderStatusBadge = ({
  status,
  size = "md",
  className = "",
}: OrderStatusBadgeProps) => {
  const variant = getStatusVariant(status);
  const sizeStyles = getSizeStyles(size);
  const label = getStatusLabel(status);

  return (
    <Badge variant={variant} className={cn(sizeStyles, className)}>
      {label}
    </Badge>
  );
};

export default OrderStatusBadge;
