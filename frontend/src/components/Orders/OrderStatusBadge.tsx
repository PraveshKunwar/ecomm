"use client";

import { OrderStatus } from "@/src/types";
import { Badge, BadgeProps } from "@/src/components/ui/badge";
import { cn } from "@/src/lib/utils";

interface OrderStatusBadgeProps {
  status: OrderStatus;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const VARIANTS: Record<string, BadgeProps["variant"]> = {
  pending: "warning",
  confirmed: "info",
  processing: "info",
  shipped: "default",
  delivered: "success",
  cancelled: "destructive",
};

const SIZES = {
  sm: "text-xs px-2 py-0.5",
  md: "text-sm px-2.5 py-1",
  lg: "text-base px-3 py-1.5",
};

export const OrderStatusBadge = ({
  status,
  size = "md",
  className,
}: OrderStatusBadgeProps) => (
  <Badge
    variant={VARIANTS[status] ?? "outline"}
    className={cn("gap-1.5 capitalize", SIZES[size], className)}
  >
    <span className="h-1.5 w-1.5 rounded-full bg-current" />
    {status}
  </Badge>
);

export default OrderStatusBadge;
