"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth/AuthContext";
import { formatCurrency } from "@/lib/format";
import type { PaginatedOrders } from "@/lib/types";

export default function OrdersPage() {
  const { user, isLoading: authLoading, authFetch } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<PaginatedOrders | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (user) {
      authFetch<PaginatedOrders>("/orders")
        .then(setOrders)
        .catch((err) => setError(err instanceof ApiError ? err.message : "Failed to load orders."));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (authLoading || !user) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <p className="text-charcoal/70">Loading...</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="mb-6 font-display text-3xl text-charcoal">Your Orders</h1>

      {error && (
        <p role="alert" className="mb-4 rounded bg-dusty-rose/20 px-3 py-2 text-sm text-charcoal">
          {error}
        </p>
      )}

      {!orders || orders.items.length === 0 ? (
        <p className="text-charcoal/70">You have no orders yet.</p>
      ) : (
        <ul className="divide-y divide-warm-beige">
          {orders.items.map((order) => (
            <li key={order.id} className="py-4">
              <Link href={`/orders/${order.id}`} className="flex items-center justify-between">
                <div>
                  <p className="text-charcoal">Order #{order.id.slice(0, 8)}</p>
                  <p className="text-sm capitalize text-charcoal/70">{order.status}</p>
                </div>
                <p className="text-charcoal">{formatCurrency(order.total)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
