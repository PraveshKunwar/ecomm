"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { cn } from "@/src/lib/utils";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Warehouse,
  Store,
  ShoppingBag,
  Receipt,
  CreditCard,
} from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/src/components/ui/sheet";
import { BrandMark } from "./BrandMark";

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const menuGroups = [
  {
    label: "Shop",
    items: [
      { name: "Store", path: "/store", icon: Store },
      { name: "Cart", path: "/cart", icon: ShoppingBag },
      { name: "Checkout", path: "/checkout", icon: CreditCard },
      { name: "My Orders", path: "/my-orders", icon: Receipt },
    ],
  },
  {
    label: "Manage",
    items: [
      { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
      { name: "Products", path: "/products", icon: Package },
      { name: "Inventory", path: "/inventory", icon: Warehouse },
      { name: "Orders", path: "/orders", icon: ShoppingCart },
    ],
  },
];

const SidebarContent = ({ onClose }: { onClose?: () => void }) => {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-card">
      <div className="flex h-16 shrink-0 items-center border-b px-5">
        <BrandMark />
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto p-3">
        {menuGroups.map((group) => (
          <div key={group.label} className="space-y-1">
            <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {group.label}
            </p>
            {group.items.map(({ name, path, icon: Icon }) => {
              const isActive = pathname === path || pathname.startsWith(path + "/");

              return (
                <Link
                  key={path}
                  href={path}
                  onClick={onClose}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-full before:bg-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span>{name}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    </div>
  );
};

export const Sidebar = ({ isOpen = false, onClose }: SidebarProps) => {
  return (
    <>
      {/* Mobile drawer */}
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent side="left" className="w-64 p-0 md:hidden" aria-describedby={undefined}>
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarContent onClose={onClose} />
        </SheetContent>
      </Sheet>

      {/* Desktop sidebar, full height */}
      <aside className="hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:block md:w-64 md:border-r">
        <SidebarContent />
      </aside>
    </>
  );
};
