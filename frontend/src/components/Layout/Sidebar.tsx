"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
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
import { Sheet, SheetContent } from "@/src/components/ui/sheet";

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const menuItems = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Store",
    path: "/store",
    icon: Store,
  },
  {
    name: "Products",
    path: "/products",
    icon: Package,
  },
  {
    name: "Cart",
    path: "/cart",
    icon: ShoppingBag,
  },
  {
    name: "Orders",
    path: "/orders",
    icon: ShoppingCart,
  },
  {
    name: "My Orders",
    path: "/my-orders",
    icon: Receipt,
  },
  {
    name: "Inventory",
    path: "/inventory",
    icon: Warehouse,
  },
  {
    name: "Checkout",
    path: "/checkout",
    icon: CreditCard,
  },
];

const SidebarContent = ({ onClose }: { onClose?: () => void }) => {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between border-b p-6">
        <h1 className="text-xl font-semibold tracking-tight">E-commerce Admin</h1>
      </div>

      <nav className="flex-1 space-y-1 p-4">
        {menuItems.map((item, index) => {
          const isActive =
            pathname === item.path || pathname.startsWith(item.path + "/");
          const Icon = item.icon;

          return (
            <motion.div
              key={item.path}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Link
                href={item.path}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all hover:bg-accent hover:text-accent-foreground",
                  isActive
                    ? "bg-accent text-accent-foreground shadow-sm"
                    : "text-muted-foreground"
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{item.name}</span>
                {isActive && (
                  <motion.div
                    layoutId="activeIndicator"
                    className="ml-auto h-1.5 w-1.5 rounded-full bg-primary shrink-0"
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                )}
              </Link>
            </motion.div>
          );
        })}
      </nav>
    </div>
  );
};

export const Sidebar = ({ isOpen = true, onClose }: SidebarProps) => {
  return (
    <>
      {/* Mobile Sidebar - Sheet */}
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent side="left" className="w-64 p-0 md:hidden">
          <SidebarContent onClose={onClose} />
        </SheetContent>
      </Sheet>

      {/* Desktop Sidebar - Always visible, fixed position */}
      <aside className="hidden md:block md:fixed md:inset-y-0 md:left-0 md:top-16 md:z-30 md:w-64 md:border-r md:bg-white">
        <SidebarContent />
      </aside>
    </>
  );
};
