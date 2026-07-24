"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

import { ApiError, apiFetch } from "@/lib/api-client";
import { useAuth } from "@/lib/auth/AuthContext";
import { useCartCount } from "@/lib/cart/CartCountContext";
import { getCartSessionId } from "@/lib/cart-session";
import { formatCurrency } from "@/lib/format";
import type { Cart } from "@/lib/types";

export default function CartPage() {
  const { user, isLoading: authLoading, authFetch } = useAuth();
  const { refreshCartCount } = useCartCount();
  const [cart, setCart] = useState<Cart | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [couponMessage, setCouponMessage] = useState<string | null>(null);

  async function cartRequest<T>(path: string, init?: RequestInit): Promise<T> {
    if (user) {
      return authFetch<T>(path, init);
    }
    const sessionId = getCartSessionId();
    const separator = path.includes("?") ? "&" : "?";
    return apiFetch<T>(`${path}${separator}session_id=${encodeURIComponent(sessionId)}`, init);
  }

  async function loadCart() {
    setIsLoading(true);
    try {
      setCart(await cartRequest<Cart>("/cart"));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load your cart.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    if (!authLoading) {
      void loadCart();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user]);

  async function updateQuantity(itemId: string, quantity: number) {
    try {
      setCart(
        await cartRequest<Cart>(`/cart/items/${itemId}`, {
          method: "PATCH",
          body: JSON.stringify({ quantity }),
        }),
      );
      await refreshCartCount();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update item.");
    }
  }

  async function removeItem(itemId: string) {
    try {
      setCart(await cartRequest<Cart>(`/cart/items/${itemId}`, { method: "DELETE" }));
      await refreshCartCount();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to remove item.");
    }
  }

  async function applyCoupon(event: FormEvent) {
    event.preventDefault();
    setCouponMessage(null);
    if (!cart) return;
    try {
      const result = await authFetch<{ code: string; discount_amount: number }>("/coupons/validate", {
        method: "POST",
        body: JSON.stringify({ code: couponCode, cart_total: cart.subtotal }),
      });
      setCouponMessage(
        `Coupon "${result.code}" applies a ${formatCurrency(result.discount_amount)} discount at checkout.`,
      );
    } catch (err) {
      setCouponMessage(err instanceof ApiError ? err.message : "Invalid coupon.");
    }
  }

  if (isLoading || authLoading) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <p className="text-charcoal/70">Loading your cart...</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="mb-6 font-display text-3xl text-charcoal">Your Cart</h1>

      {error && (
        <p role="alert" className="mb-4 rounded bg-dusty-rose/20 px-3 py-2 text-sm text-charcoal">
          {error}
        </p>
      )}

      {!cart || cart.items.length === 0 ? (
        <p className="text-charcoal/70">
          Your cart is empty.{" "}
          <Link href="/products" className="text-matte-gold hover:underline">
            Continue shopping
          </Link>
          .
        </p>
      ) : (
        <>
          <ul className="mb-6 divide-y divide-warm-beige">
            {cart.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between py-4">
                <div>
                  <p className="text-charcoal">{item.product_name}</p>
                  <p className="text-sm text-charcoal/70">{formatCurrency(item.unit_price)} each</p>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(event) => updateQuantity(item.id, Number(event.target.value))}
                    className="w-16 rounded border border-warm-beige px-2 py-1"
                  />
                  <p className="w-20 text-right text-charcoal">{formatCurrency(item.line_total)}</p>
                  <button onClick={() => removeItem(item.id)} className="text-sm text-dusty-rose">
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="mb-6 flex items-center justify-between border-t border-warm-beige pt-4">
            <span className="text-lg text-charcoal">Subtotal</span>
            <span className="text-lg text-charcoal">{formatCurrency(cart.subtotal)}</span>
          </div>

          {user && (
            <>
              <form onSubmit={applyCoupon} className="mb-2 flex gap-2">
                <input
                  placeholder="Coupon code"
                  value={couponCode}
                  onChange={(event) => setCouponCode(event.target.value)}
                  className="flex-1 rounded border border-warm-beige px-3 py-2"
                />
                <button type="submit" className="rounded border border-warm-beige px-4 py-2">
                  Apply
                </button>
              </form>
              {couponMessage && <p className="mb-6 text-sm text-charcoal/70">{couponMessage}</p>}
            </>
          )}

          {user ? (
            <Link
              href="/checkout"
              className="block w-full rounded bg-charcoal px-4 py-3 text-center text-white"
            >
              Proceed to checkout
            </Link>
          ) : (
            <Link
              href="/login"
              className="block w-full rounded bg-charcoal px-4 py-3 text-center text-white"
            >
              Log in to checkout
            </Link>
          )}
        </>
      )}
    </main>
  );
}
