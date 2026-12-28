import { Skeleton } from "@/src/components/ui/skeleton";

export const ListSkeleton = ({ rows = 5 }: { rows?: number }) => (
  <div className="space-y-3 rounded-lg border bg-card p-4" aria-busy="true">
    {Array.from({ length: rows }, (_, i) => (
      <Skeleton key={i} className="h-12 w-full" />
    ))}
  </div>
);
