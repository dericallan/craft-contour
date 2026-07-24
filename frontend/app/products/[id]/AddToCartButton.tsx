"use client";

import { useState } from "react";

import { ApiError, apiFetch } from "@/lib/api-client";
import { trackEvent } from "@/lib/analytics";
import { useAuth } from "@/lib/auth/AuthContext";
import { useCartCount } from "@/lib/cart/CartCountContext";
import { getCartSessionId } from "@/lib/cart-session";

interface AddToCartButtonProps {
  productId: string;
  disabled?: boolean;
}

export function AddToCartButton({ productId, disabled }: AddToCartButtonProps) {
  const { user, authFetch } = useAuth();
  const { refreshCartCount } = useCartCount();
  const [status, setStatus] = useState<"idle" | "adding" | "added" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function handleAddToCart() {
    setStatus("adding");
    setMessage(null);
    try {
      if (user) {
        await authFetch("/cart/items", {
          method: "POST",
          body: JSON.stringify({ product_id: productId, quantity: 1 }),
        });
      } else {
        const sessionId = getCartSessionId();
        await apiFetch(`/cart/items?session_id=${encodeURIComponent(sessionId)}`, {
          method: "POST",
          body: JSON.stringify({ product_id: productId, quantity: 1 }),
        });
      }
      setStatus("added");
      trackEvent("add_to_cart", { product_id: productId });
      await refreshCartCount();
    } catch (err) {
      setStatus("error");
      setMessage(err instanceof ApiError ? err.message : "Failed to add to cart.");
    }
  }

  return (
    <div>
      <button
        onClick={handleAddToCart}
        disabled={disabled || status === "adding"}
        className="mt-4 rounded bg-charcoal px-6 py-3 text-white disabled:opacity-50"
      >
        {status === "adding" ? "Adding..." : status === "added" ? "Added to cart" : "Add to cart"}
      </button>
      {message && <p className="mt-2 text-sm text-dusty-rose">{message}</p>}
    </div>
  );
}
