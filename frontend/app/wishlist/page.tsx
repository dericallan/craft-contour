"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth/AuthContext";
import { formatCurrency } from "@/lib/format";
import type { Wishlist } from "@/lib/types";

export default function WishlistPage() {
  const { user, isLoading: authLoading, authFetch } = useAuth();
  const router = useRouter();
  const [wishlist, setWishlist] = useState<Wishlist | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [authLoading, user, router]);

  async function loadWishlist() {
    try {
      setWishlist(await authFetch<Wishlist>("/wishlist"));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load wishlist.");
    }
  }

  useEffect(() => {
    if (user) {
      void loadWishlist();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function removeItem(productId: string) {
    try {
      setWishlist(await authFetch<Wishlist>(`/wishlist/items/${productId}`, { method: "DELETE" }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to remove item.");
    }
  }

  if (authLoading || !user) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <p className="text-charcoal/70">Loading...</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="mb-6 font-display text-3xl text-charcoal">Your Wishlist</h1>

      {error && (
        <p role="alert" className="mb-4 rounded bg-dusty-rose/20 px-3 py-2 text-sm text-charcoal">
          {error}
        </p>
      )}

      {!wishlist || wishlist.items.length === 0 ? (
        <p className="text-charcoal/70">Your wishlist is empty.</p>
      ) : (
        <ul className="divide-y divide-warm-beige">
          {wishlist.items.map((item) => (
            <li key={item.id} className="flex items-center justify-between py-4">
              <Link href={`/products/${item.product_id}`} className="text-charcoal hover:text-matte-gold">
                {item.product_name}
              </Link>
              <div className="flex items-center gap-4">
                <span className="text-charcoal">{formatCurrency(item.price)}</span>
                <button onClick={() => removeItem(item.product_id)} className="text-sm text-dusty-rose">
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
