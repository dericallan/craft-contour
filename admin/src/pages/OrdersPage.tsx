import { useEffect, useState } from "react";

import { useAuth } from "../auth/AuthContext";
import { ApiError } from "../lib/api-client";
import { formatCurrency } from "../lib/format";
import type { Order, OrderStatus, PaginatedOrders } from "../lib/types";

const STATUS_OPTIONS: OrderStatus[] = [
  "pending",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

const PAGE_SIZE = 20;
const REFUNDABLE_STATUSES: OrderStatus[] = ["paid", "processing", "shipped"];

export function OrdersPage() {
  const { authFetch } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<OrderStatus>("pending");
  const [editTracking, setEditTracking] = useState("");

  async function loadOrders() {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), page_size: String(PAGE_SIZE) });
      if (statusFilter) params.set("status", statusFilter);
      const data = await authFetch<PaginatedOrders>(`/admin/orders?${params.toString()}`);
      setOrders(data.items);
      setTotal(data.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load orders.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, statusFilter]);

  function startEdit(order: Order) {
    setEditingId(order.id);
    setEditStatus(order.status);
    setEditTracking(order.tracking_number ?? "");
  }

  async function saveEdit(orderId: string) {
    setError(null);
    try {
      await authFetch(`/admin/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: editStatus, tracking_number: editTracking || null }),
      });
      setEditingId(null);
      await loadOrders();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update order.");
    }
  }

  async function refundOrder(orderId: string) {
    setError(null);
    try {
      await authFetch(`/orders/${orderId}/refund`, { method: "POST" });
      await loadOrders();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to refund order.");
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold text-charcoal">Orders</h1>

      {error && (
        <p role="alert" className="mb-4 rounded bg-dusty-rose/20 px-3 py-2 text-sm text-charcoal">
          {error}
        </p>
      )}

      <select
        value={statusFilter}
        onChange={(e) => {
          setPage(1);
          setStatusFilter(e.target.value);
        }}
        className="mb-4 rounded border border-warm-beige px-3 py-2"
      >
        <option value="">All statuses</option>
        {STATUS_OPTIONS.map((status) => (
          <option key={status} value={status}>
            {status}
          </option>
        ))}
      </select>

      {isLoading ? (
        <p className="text-charcoal/70">Loading...</p>
      ) : orders.length === 0 ? (
        <p className="text-charcoal/70">No orders yet.</p>
      ) : (
        <>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-warm-beige text-charcoal/70">
                <th className="py-2">Order</th>
                <th className="py-2">Status</th>
                <th className="py-2">Total</th>
                <th className="py-2">Tracking</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-b border-warm-beige/50">
                  <td className="py-2">{order.id.slice(0, 8)}</td>
                  <td className="py-2">
                    {editingId === order.id ? (
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                        className="rounded border border-warm-beige px-2 py-1"
                      >
                        {STATUS_OPTIONS.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="capitalize">{order.status}</span>
                    )}
                  </td>
                  <td className="py-2">{formatCurrency(order.total)}</td>
                  <td className="py-2">
                    {editingId === order.id ? (
                      <input
                        value={editTracking}
                        onChange={(e) => setEditTracking(e.target.value)}
                        placeholder="Tracking number"
                        className="rounded border border-warm-beige px-2 py-1"
                      />
                    ) : (
                      (order.tracking_number ?? "—")
                    )}
                  </td>
                  <td className="py-2 text-right">
                    {editingId === order.id ? (
                      <>
                        <button onClick={() => saveEdit(order.id)} className="mr-3 text-matte-gold">
                          Save
                        </button>
                        <button onClick={() => setEditingId(null)} className="text-charcoal/70">
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button onClick={() => startEdit(order)} className="mr-3 text-matte-gold">
                          Edit
                        </button>
                        {REFUNDABLE_STATUSES.includes(order.status) && (
                          <button onClick={() => refundOrder(order.id)} className="text-dusty-rose">
                            Refund
                          </button>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 flex items-center gap-3 text-sm text-charcoal">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded border border-warm-beige px-3 py-1 disabled:opacity-40"
            >
              Previous
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded border border-warm-beige px-3 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}
