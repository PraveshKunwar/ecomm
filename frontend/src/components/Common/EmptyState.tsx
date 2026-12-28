import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export const EmptyState = ({ icon: Icon, title, description, action }: EmptyStateProps) => (
  <div className="flex flex-col items-center rounded-lg border border-dashed bg-card px-6 py-14 text-center">
    <div className="mb-4 rounded-full bg-accent p-4 text-accent-foreground">
      <Icon className="h-7 w-7" />
    </div>
    <h2 className="text-lg font-semibold">{title}</h2>
    {description && (
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
    )}
    {action && <div className="mt-5">{action}</div>}
  </div>
);
