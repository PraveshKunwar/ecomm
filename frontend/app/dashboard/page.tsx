import { ProtectedRoute } from "@/src/components/Layout/ProtectedRoute";

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <div>Dashboard Content</div>
    </ProtectedRoute>
  );
}
