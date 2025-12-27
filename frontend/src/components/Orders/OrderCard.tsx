"use client";

import { motion } from "framer-motion";
import { Order, OrderStatus } from "@/src/types";
import { OrderStatusBadge } from "./OrderStatusBadge";
import { Card, CardContent, CardFooter, CardHeader } from "@/src/components/ui/card";
import { Button } from "@/src/components/ui/button";
import { Badge } from "@/src/components/ui/badge";
import { Separator } from "@/src/components/ui/separator";
import { Eye, Package } from "lucide-react";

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
  if (!address) return "No address provided";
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
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="overflow-hidden transition-all hover:shadow-lg">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h3 className="font-semibold text-base">{order.order_number}</h3>
              <OrderStatusBadge status={order.status} size="sm" />
            </div>
            <span className="text-lg font-bold">{formatCurrency(order.total_amount)}</span>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {formatDate(order.created_at)}
          </p>
        </CardHeader>

        <CardContent className="space-y-4">
          <div>
            <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
              <Package className="h-4 w-4" />
              Order Items
            </h4>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {order.items && order.items.length > 0 ? (
                order.items.map((item, index) => (
                  <div
                    key={item.id || index}
                    className="flex items-center justify-between text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-foreground">{item.product_name}</span>
                      <span className="text-muted-foreground">×{item.quantity}</span>
                    </div>
                    <span className="font-medium">
                      {formatCurrency(item.unit_price * item.quantity)}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No items</p>
              )}
            </div>
          </div>

          <Separator />

          <div>
            <h4 className="text-sm font-medium mb-1">Shipping Address</h4>
            <p className="text-sm text-muted-foreground">
              {formatAddress(order.shipping_address)}
            </p>
          </div>

          <Separator />

          <div className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Payment Method</span>
              <span className="font-medium capitalize">
                {order.payment_method || "N/A"}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Payment Status</span>
              <Badge
                variant={
                  order.payment_status === "paid"
                    ? "default"
                    : order.payment_status === "failed"
                    ? "destructive"
                    : "secondary"
                }
                className="text-xs"
              >
                {order.payment_status || "Pending"}
              </Badge>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex gap-2 pt-4">
          <Button
            variant="outline"
            className="flex-1"
            onClick={handleViewDetails}
          >
            <Eye className="mr-2 h-4 w-4" />
            View Details
          </Button>
          <Button
            className="flex-1"
            onClick={handleUpdateStatus}
            disabled={
              isUpdating ||
              order.status === "delivered" ||
              order.status === "cancelled"
            }
          >
            {isUpdating ? "Updating..." : "Update Status"}
          </Button>
        </CardFooter>
      </Card>
    </motion.div>
  );
};

export default OrderCard;
