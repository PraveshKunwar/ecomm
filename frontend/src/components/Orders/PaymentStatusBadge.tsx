import { Badge, BadgeProps } from "@/src/components/ui/badge";

// The backend reports "completed"; "paid" is kept for the frontend type
const VARIANTS: Record<string, BadgeProps["variant"]> = {
  completed: "success",
  paid: "success",
  pending: "warning",
  failed: "destructive",
  refunded: "info",
};

export const PaymentStatusBadge = ({ status }: { status?: string }) => (
  <Badge variant={VARIANTS[status || "pending"] ?? "outline"} className="capitalize">
    {status || "pending"}
  </Badge>
);
