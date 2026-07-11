import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";

import type { UserRole } from "../lib/types";
import { useAuth } from "./AuthContext";

// Baseline for any admin route: customers are never admitted to this app.
// Pass `roles` to narrow further (e.g. Settings is super_admin-only).
const DEFAULT_ALLOWED_ROLES: UserRole[] = ["admin", "super_admin"];

interface ProtectedRouteProps {
  children: ReactNode;
  roles?: UserRole[];
}

export function ProtectedRoute({ children, roles = DEFAULT_ALLOWED_ROLES }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="p-6 text-charcoal">Loading...</div>;
  }

  if (!user || !DEFAULT_ALLOWED_ROLES.includes(user.role)) {
    // Not authenticated, or a role with no access to this app at all (e.g.
    // customer) — send to login. Checked against DEFAULT_ALLOWED_ROLES
    // (not the narrower `roles` prop) so this can't redirect to "/" and
    // loop when "/" itself is the route being guarded.
    return <Navigate to="/login" replace />;
  }

  if (!roles.includes(user.role)) {
    // Authenticated admin/super_admin, but this specific route needs a
    // stricter role (e.g. Settings is super_admin-only) — back to dashboard.
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
