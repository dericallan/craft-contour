import { useEffect, useState } from "react";

import { useAuth } from "../auth/AuthContext";
import { ApiError } from "../lib/api-client";
import { formatCurrency } from "../lib/format";
import type { DashboardMetrics } from "../lib/types";

export function DashboardPage() {
  const { authFetch } = useAuth();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    authFetch<DashboardMetrics>("/admin/dashboard")
      .then(setMetrics)
      .catch((err) => setError(err instanceof ApiError ? err.message : "Failed to load dashboard."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold text-charcoal">Dashboard</h1>

      {error && (
        <p role="alert" className="mb-4 rounded bg-dusty-rose/20 px-3 py-2 text-sm text-charcoal">
          {error}
        </p>
      )}

      {!metrics ? (
        <p className="text-charcoal/70">Loading...</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded border border-warm-beige p-4">
            <div className="text-sm text-charcoal/70">Orders today</div>
            <div className="mt-1 text-2xl font-semibold text-charcoal">{metrics.orders_today}</div>
          </div>
          <div className="rounded border border-warm-beige p-4">
            <div className="text-sm text-charcoal/70">Revenue today</div>
            <div className="mt-1 text-2xl font-semibold text-charcoal">
              {formatCurrency(metrics.revenue_today)}
            </div>
          </div>
          <div className="rounded border border-warm-beige p-4">
            <div className="text-sm text-charcoal/70">Pending appointments</div>
            <div className="mt-1 text-2xl font-semibold text-charcoal">
              {metrics.pending_appointments}
            </div>
          </div>
          <div className="rounded border border-warm-beige p-4">
            <div className="text-sm text-charcoal/70">Low stock products</div>
            <div className="mt-1 text-2xl font-semibold text-charcoal">{metrics.low_stock_count}</div>
          </div>
        </div>
      )}
    </div>
  );
}
