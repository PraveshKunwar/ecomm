import { ShoppingBag } from "lucide-react";

export const BrandMark = () => (
  <div className="flex items-center gap-2.5">
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-primary to-chart-2 text-primary-foreground shadow-sm">
      <ShoppingBag className="h-5 w-5" />
    </span>
    <span className="text-base font-bold tracking-tight">E-commerce Admin</span>
  </div>
);
