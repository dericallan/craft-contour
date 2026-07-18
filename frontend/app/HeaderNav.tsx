"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "@/lib/auth/AuthContext";

export function HeaderNav() {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.push("/");
  }

  return (
    <header className="border-b border-warm-beige px-6 py-4">
      <nav className="mx-auto flex max-w-6xl items-center justify-between">
        <Link href="/" className="font-display text-lg text-charcoal">
          Craft &amp; Contour
        </Link>
        <div className="flex items-center gap-4 text-sm text-charcoal">
          <Link href="/products" className="hover:text-matte-gold">
            Shop
          </Link>
          <Link href="/appointments" className="hover:text-matte-gold">
            Appointments
          </Link>
          {!isLoading && user ? (
            <>
              <Link href="/wishlist" className="hover:text-matte-gold">
                Wishlist
              </Link>
              <Link href="/cart" className="hover:text-matte-gold">
                Cart
              </Link>
              <Link href="/orders" className="hover:text-matte-gold">
                Orders
              </Link>
              <button onClick={handleLogout} className="text-dusty-rose hover:underline">
                Log out
              </button>
            </>
          ) : (
            !isLoading && (
              <>
                <Link href="/cart" className="hover:text-matte-gold">
                  Cart
                </Link>
                <Link href="/login" className="hover:text-matte-gold">
                  Log in
                </Link>
                <Link href="/register" className="hover:text-matte-gold">
                  Register
                </Link>
              </>
            )
          )}
        </div>
      </nav>
    </header>
  );
}
