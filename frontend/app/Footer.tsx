import Link from "next/link";

const FOCUS_RING =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-matte-gold";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-warm-beige px-6 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 text-center sm:flex-row sm:items-start sm:justify-between sm:text-left">
        <div>
          <p className="font-display text-lg text-charcoal">Craft &amp; Contour</p>
          <p className="mt-1 max-w-xs text-sm text-charcoal/70">
            Handcrafted creations and makeup artistry, made personal.
          </p>
          <div className="mt-4 flex flex-col items-center gap-1 sm:items-start">
            <a
              href="https://www.instagram.com/craft_contour"
              target="_blank"
              rel="noopener noreferrer"
              className={`text-sm text-charcoal hover:text-matte-gold ${FOCUS_RING}`}
            >
              @craft_contour
            </a>
            <a href="tel:+918431513874" className={`text-sm text-charcoal hover:text-matte-gold ${FOCUS_RING}`}>
              +91 8431513874
            </a>
          </div>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-6 gap-y-2 sm:justify-end">
          <Link href="/products" className={`text-sm text-charcoal hover:text-matte-gold ${FOCUS_RING}`}>
            Shop
          </Link>
          <Link href="/appointments" className={`text-sm text-charcoal hover:text-matte-gold ${FOCUS_RING}`}>
            Appointments
          </Link>
          <Link href="/cart" className={`text-sm text-charcoal hover:text-matte-gold ${FOCUS_RING}`}>
            Cart
          </Link>
          <Link href="/login" className={`text-sm text-charcoal hover:text-matte-gold ${FOCUS_RING}`}>
            Log in
          </Link>
        </nav>
      </div>
      <p className="mt-8 text-center text-xs text-charcoal/50">
        &copy; {year} Craft &amp; Contour. All rights reserved.
      </p>
    </footer>
  );
}
