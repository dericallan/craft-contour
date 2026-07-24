"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { apiFetch } from "../api-client";
import { useAuth } from "../auth/AuthContext";
import { peekCartSessionId } from "../cart-session";
import type { Cart } from "../types";

interface CartCountContextValue {
  cartCount: number;
  refreshCartCount: () => Promise<void>;
}

const CartCountContext = createContext<CartCountContextValue | null>(null);

export function CartCountProvider({ children }: { children: ReactNode }) {
  const { user, authFetch } = useAuth();
  const [cartCount, setCartCount] = useState(0);

  const refreshCartCount = useCallback(async () => {
    try {
      if (user) {
        const cart = await authFetch<Cart>("/cart");
        setCartCount(cart.items.reduce((sum, item) => sum + item.quantity, 0));
        return;
      }
      const sessionId = peekCartSessionId();
      if (!sessionId) {
        setCartCount(0);
        return;
      }
      const cart = await apiFetch<Cart>(`/cart?session_id=${encodeURIComponent(sessionId)}`);
      setCartCount(cart.items.reduce((sum, item) => sum + item.quantity, 0));
    } catch {
      setCartCount(0);
    }
  }, [user, authFetch]);

  useEffect(() => {
    void refreshCartCount();
  }, [refreshCartCount]);

  const value = useMemo(() => ({ cartCount, refreshCartCount }), [cartCount, refreshCartCount]);

  return <CartCountContext.Provider value={value}>{children}</CartCountContext.Provider>;
}

export function useCartCount(): CartCountContextValue {
  const context = useContext(CartCountContext);
  if (!context) {
    throw new Error("useCartCount must be used within a CartCountProvider");
  }
  return context;
}
