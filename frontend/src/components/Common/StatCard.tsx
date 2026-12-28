import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/src/components/ui/card";
import { cn } from "@/src/lib/utils";

const TONES = {
  primary: { bar: "border-t-primary", icon: "bg-primary/10 text-primary" },
  accent: { bar: "border-t-chart-2", icon: "bg-accent text-accent-foreground" },
  success: { bar: "border-t-success", icon: "bg-success/10 text-success" },
  warning: { bar: "border-t-warning", icon: "bg-warning/15 text-warning-foreground dark:text-warning" },
  destructive: { bar: "border-t-destructive", icon: "bg-destructive/10 text-destructive" },
};

interface StatCardProps {
  title: string;
  value: React.ReactNode;
  icon: LucideIcon;
  tone?: keyof typeof TONES;
}

export const StatCard = ({ title, value, icon: Icon, tone = "primary" }: StatCardProps) => (
  <Card className={cn("border-t-4", TONES[tone].bar)}>
    <CardContent className="flex items-center justify-between gap-4 p-5">
      <div className="min-w-0">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        <p className="mt-1 truncate text-2xl font-bold">{value}</p>
      </div>
      <span className={cn("rounded-xl p-3", TONES[tone].icon)}>
        <Icon className="h-5 w-5" />
      </span>
    </CardContent>
  </Card>
);
