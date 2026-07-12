"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth/AuthContext";
import { formatCurrency } from "@/lib/format";
import type { Order } from "@/lib/types";

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const { user, isLoading: authLoading, authFetch } = useAuth();
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [authLoading, user, router]);

  async function loadOrder() {
    try {
      setOrder(await authFetch<Order>(`/orders/${id}`));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load order.");
    }
  }

  useEffect(() => {
    if (user) {
      void loadOrder();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, id]);

  async function handleCancel() {
    setIsCancelling(true);
    try {
      setOrder(await authFetch<Order>(`/orders/${id}/cancel`, { method: "POST" }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to cancel order.");
    } finally {
      setIsCancelling(false);
    }
  }

  if (authLoading || !user || !order) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-10">
        <p className="text-charcoal/70">Loading...</p>
      </main>
    );
  }

  const canCancel = ["pending", "paid", "processing"].includes(order.status);

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="mb-2 font-display text-3xl text-charcoal">Order #{order.id.slice(0, 8)}</h1>
      <p className="mb-6 text-sm capitalize text-charcoal/70">Status: {order.status}</p>

      {error && (
        <p role="alert" className="mb-4 rounded bg-dusty-rose/20 px-3 py-2 text-sm text-charcoal">
          {error}
        </p>
      )}

      <ul className="mb-6 divide-y divide-warm-beige">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-center justify-between py-3">
            <span className="text-charcoal">
              {item.product_name} &times; {item.quantity}
            </span>
            <span className="text-charcoal">{formatCurrency(item.unit_price * item.quantity)}</span>
          </li>
        ))}
      </ul>

      <div className="mb-6 space-y-1 text-sm text-charcoal">
        <p>Subtotal: {formatCurrency(order.subtotal)}</p>
        <p>Discount: -{formatCurrency(order.discount_total)}</p>
        <p>Shipping: {formatCurrency(order.shipping_total)}</p>
        <p className="font-semibold">Total: {formatCurrency(order.total)}</p>
      </div>

      <div className="mb-6 text-sm text-charcoal">
        <p className="font-semibold">Shipping to</p>
        <p>{order.shipping_address.line1}</p>
        {order.shipping_address.line2 && <p>{order.shipping_address.line2}</p>}
        <p>
          {order.shipping_address.city}, {order.shipping_address.region}{" "}
          {order.shipping_address.postal_code}
        </p>
        <p>{order.shipping_address.country}</p>
      </div>

      {order.tracking_number && (
        <p className="mb-6 text-sm text-charcoal">Tracking number: {order.tracking_number}</p>
      )}

      {canCancel && (
        <button
          onClick={handleCancel}
          disabled={isCancelling}
          className="rounded border border-dusty-rose px-4 py-2 text-dusty-rose disabled:opacity-50"
        >
          {isCancelling ? "Cancelling..." : "Cancel order"}
        </button>
      )}
    </main>
  );
}
