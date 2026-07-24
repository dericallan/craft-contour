"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/lib/auth/AuthContext";
import { useCartCount } from "@/lib/cart/CartCountContext";

const FOCUS_RING =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-matte-gold";

interface NavLinksProps {
  linkClassName: (active: boolean) => string;
  onNavigate?: () => void;
}

function NavLinks({ linkClassName, onNavigate }: NavLinksProps) {
  const { user, isLoading, logout } = useAuth();
  const { cartCount } = useCartCount();
  const router = useRouter();
  const pathname = usePathname();

  function isActive(href: string): boolean {
    return pathname === href || Boolean(pathname?.startsWith(`${href}/`));
  }

  async function handleLogout() {
    onNavigate?.();
    await logout();
    router.push("/");
  }

  return (
    <>
      <Link
        href="/products"
        aria-current={isActive("/products") ? "page" : undefined}
        onClick={onNavigate}
        className={linkClassName(isActive("/products"))}
      >
        Shop
      </Link>
      <Link
        href="/appointments"
        aria-current={isActive("/appointments") ? "page" : undefined}
        onClick={onNavigate}
        className={linkClassName(isActive("/appointments"))}
      >
        Appointments
      </Link>
      {!isLoading && user ? (
        <>
          <Link
            href="/wishlist"
            aria-current={isActive("/wishlist") ? "page" : undefined}
            onClick={onNavigate}
            className={linkClassName(isActive("/wishlist"))}
          >
            Wishlist
          </Link>
          <Link
            href="/cart"
            aria-current={isActive("/cart") ? "page" : undefined}
            onClick={onNavigate}
            className={linkClassName(isActive("/cart"))}
          >
            Cart
            {cartCount > 0 && (
              <span className="ml-1.5 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-matte-gold px-1 text-xs font-medium text-white">
                {cartCount}
              </span>
            )}
          </Link>
          <Link
            href="/orders"
            aria-current={isActive("/orders") ? "page" : undefined}
            onClick={onNavigate}
            className={linkClassName(isActive("/orders"))}
          >
            Orders
          </Link>
          <button onClick={handleLogout} className={`text-left text-dusty-rose hover:underline ${FOCUS_RING}`}>
            Log out
          </button>
        </>
      ) : (
        !isLoading && (
          <>
            <Link
              href="/cart"
              aria-current={isActive("/cart") ? "page" : undefined}
              onClick={onNavigate}
              className={linkClassName(isActive("/cart"))}
            >
              Cart
              {cartCount > 0 && (
                <span className="ml-1.5 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-matte-gold px-1 text-xs font-medium text-white">
                  {cartCount}
                </span>
              )}
            </Link>
            <Link
              href="/login"
              aria-current={isActive("/login") ? "page" : undefined}
              onClick={onNavigate}
              className={linkClassName(isActive("/login"))}
            >
              Log in
            </Link>
            <Link
              href="/register"
              aria-current={isActive("/register") ? "page" : undefined}
              onClick={onNavigate}
              className={linkClassName(isActive("/register"))}
            >
              Register
            </Link>
          </>
        )
      )}
    </>
  );
}

export function HeaderNav() {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isMenuOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsMenuOpen(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMenuOpen]);

  return (
    <header className="border-b border-warm-beige px-6 py-4">
      <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center justify-between">
        <Link href="/" className={`font-display text-lg text-charcoal ${FOCUS_RING}`}>
          Craft &amp; Contour
        </Link>

        {/* Desktop nav -- unchanged visually, hidden below md */}
        <div className="hidden items-center gap-4 text-sm text-charcoal md:flex">
          <NavLinks
            linkClassName={(active) =>
              `hover:text-matte-gold ${FOCUS_RING} ${active ? "font-medium text-matte-gold" : ""}`
            }
          />
        </div>

        {/* Mobile hamburger */}
        <button
          type="button"
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-nav-menu"
          onClick={() => setIsMenuOpen((open) => !open)}
          className={`flex h-11 w-11 items-center justify-center text-charcoal md:hidden ${FOCUS_RING}`}
        >
          {isMenuOpen ? (
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          ) : (
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>
      </nav>

      {/* Mobile menu panel */}
      <div id="mobile-nav-menu" hidden={!isMenuOpen} className="md:hidden">
        <div className="mx-auto mt-4 flex max-w-6xl flex-col gap-1 border-t border-warm-beige pt-4">
          <NavLinks
            onNavigate={() => setIsMenuOpen(false)}
            linkClassName={(active) =>
              `rounded px-2 py-3 text-base text-charcoal hover:bg-warm-beige/40 ${FOCUS_RING} ${
                active ? "font-medium text-matte-gold" : ""
              }`
            }
          />
        </div>
      </div>
    </header>
  );
}
