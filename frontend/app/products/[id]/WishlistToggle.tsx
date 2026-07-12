"use client";

import { useEffect, useState } from "react";

import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth/AuthContext";
import type { Wishlist } from "@/lib/types";

interface WishlistToggleProps {
  productId: string;
}

export function WishlistToggle({ productId }: WishlistToggleProps) {
  const { user, isLoading, authFetch } = useAuth();
  const [isSaved, setIsSaved] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      authFetch<Wishlist>("/wishlist")
        .then((wishlist) => setIsSaved(wishlist.items.some((item) => item.product_id === productId)))
        .catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, productId]);

  if (isLoading || !user) {
    return null;
  }

  async function toggle() {
    setIsBusy(true);
    setError(null);
    try {
      if (isSaved) {
        await authFetch(`/wishlist/items/${productId}`, { method: "DELETE" });
        setIsSaved(false);
      } else {
        await authFetch("/wishlist/items", {
          method: "POST",
          body: JSON.stringify({ product_id: productId }),
        });
        setIsSaved(true);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to update wishlist.");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div>
      <button
        onClick={toggle}
        disabled={isBusy}
        className="mt-2 text-sm text-matte-gold hover:underline disabled:opacity-50"
      >
        {isSaved ? "♥ Saved to wishlist" : "♡ Save to wishlist"}
      </button>
      {error && <p className="mt-1 text-sm text-dusty-rose">{error}</p>}
    </div>
  );
}
