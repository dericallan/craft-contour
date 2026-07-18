"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { ApiError } from "@/lib/api-client";
import { trackEvent } from "@/lib/analytics";
import { useAuth } from "@/lib/auth/AuthContext";
import { clearCartSessionId } from "@/lib/cart-session";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const initialAddress = {
  label: "",
  line1: "",
  line2: "",
  city: "",
  region: "",
  postal_code: "",
  country: "India",
};

export default function CheckoutPage() {
  const { user, isLoading, authFetch } = useAuth();
  const router = useRouter();
  const [address, setAddress] = useState(initialAddress);
  const [couponCode, setCouponCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [isLoading, user, router]);

  useEffect(() => {
    if (user) {
      trackEvent("checkout_start");
    }
  }, [user]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const order = await authFetch<{
        id: string;
        total: number;
        razorpay_order_id: string | null;
        razorpay_key_id: string | null;
      }>("/orders/checkout", {
        method: "POST",
        body: JSON.stringify({
          shipping_address: {
            ...address,
            label: address.label || null,
            line2: address.line2 || null,
          },
          coupon_code: couponCode || null,
        }),
      });
      clearCartSessionId();
      trackEvent("purchase", { order_id: order.id, total: order.total });

      // No gateway configured yet (dev default, no Razorpay keys) -- skip the
      // payment widget and go straight to the order, same graceful-degradation
      // pattern as the SMTP log-fallback.
      if (order.razorpay_order_id && order.razorpay_key_id) {
        const loaded = await loadRazorpayScript();
        if (loaded && window.Razorpay) {
          const razorpay = new window.Razorpay({
            key: order.razorpay_key_id,
            amount: Math.round(order.total * 100),
            currency: "INR",
            order_id: order.razorpay_order_id,
            name: "Craft & Contour",
            // The webhook is the source of truth for payment confirmation --
            // this handler is purely informational navigation.
            handler: () => router.push(`/orders/${order.id}`),
            modal: { ondismiss: () => router.push(`/orders/${order.id}`) },
          });
          razorpay.open();
          return;
        }
      }

      router.push(`/orders/${order.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to place your order.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading || !user) {
    return (
      <main className="mx-auto max-w-xl px-6 py-10">
        <p className="text-charcoal/70">Loading...</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-xl px-6 py-10">
      <h1 className="mb-6 font-display text-3xl text-charcoal">Checkout</h1>

      {error && (
        <p role="alert" className="mb-4 rounded bg-dusty-rose/20 px-3 py-2 text-sm text-charcoal">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        <label className="block text-sm text-charcoal">
          Address label (optional)
          <input
            value={address.label}
            onChange={(event) => setAddress((a) => ({ ...a, label: event.target.value }))}
            className="mt-1 w-full rounded border border-warm-beige px-3 py-2"
          />
        </label>
        <label className="block text-sm text-charcoal">
          Address line 1
          <input
            required
            value={address.line1}
            onChange={(event) => setAddress((a) => ({ ...a, line1: event.target.value }))}
            className="mt-1 w-full rounded border border-warm-beige px-3 py-2"
          />
        </label>
        <label className="block text-sm text-charcoal">
          Address line 2 (optional)
          <input
            value={address.line2}
            onChange={(event) => setAddress((a) => ({ ...a, line2: event.target.value }))}
            className="mt-1 w-full rounded border border-warm-beige px-3 py-2"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm text-charcoal">
            City
            <input
              required
              value={address.city}
              onChange={(event) => setAddress((a) => ({ ...a, city: event.target.value }))}
              className="mt-1 w-full rounded border border-warm-beige px-3 py-2"
            />
          </label>
          <label className="block text-sm text-charcoal">
            State
            <input
              required
              value={address.region}
              onChange={(event) => setAddress((a) => ({ ...a, region: event.target.value }))}
              className="mt-1 w-full rounded border border-warm-beige px-3 py-2"
            />
          </label>
          <label className="block text-sm text-charcoal">
            PIN code
            <input
              required
              value={address.postal_code}
              onChange={(event) => setAddress((a) => ({ ...a, postal_code: event.target.value }))}
              className="mt-1 w-full rounded border border-warm-beige px-3 py-2"
            />
          </label>
          <label className="block text-sm text-charcoal">
            Country
            <input
              required
              value={address.country}
              onChange={(event) => setAddress((a) => ({ ...a, country: event.target.value }))}
              className="mt-1 w-full rounded border border-warm-beige px-3 py-2"
            />
          </label>
        </div>
        <label className="block text-sm text-charcoal">
          Coupon code (optional)
          <input
            value={couponCode}
            onChange={(event) => setCouponCode(event.target.value)}
            className="mt-1 w-full rounded border border-warm-beige px-3 py-2"
          />
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded bg-charcoal px-4 py-3 text-white disabled:opacity-50"
        >
          {isSubmitting ? "Placing order..." : "Place order"}
        </button>
      </form>
    </main>
  );
}
