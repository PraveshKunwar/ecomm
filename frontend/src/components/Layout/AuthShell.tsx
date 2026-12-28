import { PackageCheck, ShieldCheck, ShoppingBag } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { BrandMark } from "./BrandMark";

const HIGHLIGHTS = [
  { Icon: ShoppingBag, text: "Browse the catalog and check out in a few steps" },
  { Icon: PackageCheck, text: "Track stock and orders in one place" },
  { Icon: ShieldCheck, text: "Admin tools for products and inventory" },
];

export const AuthShell = ({ children }: { children: React.ReactNode }) => (
  <div className="grid min-h-screen bg-background lg:grid-cols-2">
    <aside className="hidden flex-col justify-between bg-linear-to-br from-brand-from via-brand-via to-brand-to p-12 text-brand-foreground lg:flex">
      <p className="flex items-center gap-2 font-bold">
        <ShoppingBag className="h-6 w-6" /> E-commerce Admin
      </p>
      <div className="space-y-8">
        <h2 className="max-w-md text-4xl font-bold leading-tight tracking-tight">
          Your store, from shelf to doorstep.
        </h2>
        <ul className="space-y-4">
          {HIGHLIGHTS.map(({ Icon, text }) => (
            <li key={text} className="flex items-center gap-3">
              <span className="rounded-lg bg-brand-foreground/15 p-2">
                <Icon className="h-5 w-5" />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </div>
      <span />
    </aside>

    <main className="relative flex items-center justify-center p-4">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center lg:hidden">
          <BrandMark />
        </div>
        {children}
      </div>
    </main>
  </div>
);
