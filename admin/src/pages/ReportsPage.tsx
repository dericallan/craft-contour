import { useEffect, useState } from "react";

import { useAuth } from "../auth/AuthContext";
import { API_BASE_URL, ApiError } from "../lib/api-client";
import { formatCurrency } from "../lib/format";
import type { AppointmentReport, SalesReport } from "../lib/types";

function daysAgoIso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().slice(0, 10);
}

export function ReportsPage() {
  const { authFetch, accessToken } = useAuth();
  const [dateFrom, setDateFrom] = useState(daysAgoIso(30));
  const [dateTo, setDateTo] = useState(daysAgoIso(0));
  const [salesReport, setSalesReport] = useState<SalesReport | null>(null);
  const [appointmentReport, setAppointmentReport] = useState<AppointmentReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState<string | null>(null);

  async function loadReports() {
    setError(null);
    try {
      const params = new URLSearchParams({ from: dateFrom, to: dateTo });
      const [sales, appointments] = await Promise.all([
        authFetch<SalesReport>(`/admin/reports/sales?${params}`),
        authFetch<AppointmentReport>(`/admin/reports/appointments?${params}`),
      ]);
      setSalesReport(sales);
      setAppointmentReport(appointments);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load reports.");
    }
  }

  useEffect(() => {
    void loadReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateFrom, dateTo]);

  async function downloadCsv(type: "sales" | "appointments") {
    setIsDownloading(type);
    setError(null);
    try {
      const params = new URLSearchParams({ type, from: dateFrom, to: dateTo });
      const response = await fetch(`${API_BASE_URL}/admin/reports/export?${params}`, {
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      });
      if (!response.ok) {
        throw new Error("Export failed.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${type}-report-${dateFrom}-to-${dateTo}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setError(`Failed to export ${type} report.`);
    } finally {
      setIsDownloading(null);
    }
  }

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold text-charcoal">Reports</h1>

      {error && (
        <p role="alert" className="mb-4 rounded bg-dusty-rose/20 px-3 py-2 text-sm text-charcoal">
          {error}
        </p>
      )}

      <div className="mb-6 flex flex-wrap items-end gap-3">
        <label className="text-sm text-charcoal">
          From
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="mt-1 block rounded border border-warm-beige px-3 py-2"
          />
        </label>
        <label className="text-sm text-charcoal">
          To
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="mt-1 block rounded border border-warm-beige px-3 py-2"
          />
        </label>
      </div>

      <section className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-medium text-charcoal">Sales</h2>
          <button
            onClick={() => downloadCsv("sales")}
            disabled={isDownloading === "sales"}
            className="rounded border border-warm-beige px-3 py-1.5 text-sm disabled:opacity-50"
          >
            {isDownloading === "sales" ? "Exporting..." : "Export CSV"}
          </button>
        </div>

        {!salesReport ? (
          <p className="text-charcoal/70">Loading...</p>
        ) : (
          <>
            <p className="mb-3 text-sm text-charcoal/70">
              {salesReport.order_count} orders · {formatCurrency(salesReport.total_revenue)} revenue
            </p>
            {salesReport.top_products.length === 0 ? (
              <p className="text-charcoal/70">No sales in this period.</p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-warm-beige text-charcoal/70">
                    <th className="py-2">Product</th>
                    <th className="py-2">Quantity sold</th>
                    <th className="py-2">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {salesReport.top_products.map((product) => (
                    <tr key={product.product_id} className="border-b border-warm-beige/50">
                      <td className="py-2">{product.product_name}</td>
                      <td className="py-2">{product.quantity_sold}</td>
                      <td className="py-2">{formatCurrency(product.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-medium text-charcoal">Appointments</h2>
          <button
            onClick={() => downloadCsv("appointments")}
            disabled={isDownloading === "appointments"}
            className="rounded border border-warm-beige px-3 py-1.5 text-sm disabled:opacity-50"
          >
            {isDownloading === "appointments" ? "Exporting..." : "Export CSV"}
          </button>
        </div>

        {!appointmentReport ? (
          <p className="text-charcoal/70">Loading...</p>
        ) : appointmentReport.total === 0 ? (
          <p className="text-charcoal/70">No appointments in this period.</p>
        ) : (
          <>
            <p className="mb-3 text-sm text-charcoal/70">
              {appointmentReport.total} total ·{" "}
              {appointmentReport.by_status.map((s) => `${s.status}: ${s.count}`).join(", ")}
            </p>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-warm-beige text-charcoal/70">
                  <th className="py-2">Service</th>
                  <th className="py-2">Count</th>
                </tr>
              </thead>
              <tbody>
                {appointmentReport.by_service.map((service) => (
                  <tr key={service.service_id} className="border-b border-warm-beige/50">
                    <td className="py-2">{service.service_name}</td>
                    <td className="py-2">{service.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>
    </div>
  );
}
