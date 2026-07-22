import Link from "next/link";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Custom Enquiries — Craft & Contour",
  description: "Get in touch about a custom crochet piece, brooch, bouquet, candle, or makeup request.",
};

export default function EnquirePage() {
  return (
    <main className="mx-auto max-w-xl px-6 py-20 text-center">
      <h1 className="font-display text-3xl text-charcoal md:text-4xl">Custom Enquiries</h1>
      <p className="mt-6 text-charcoal/80">
        We&apos;re putting together a dedicated way for you to reach us about custom crochet pieces,
        brooches, bouquets, candles, and makeup requests — this page will be ready soon.
      </p>
      <p className="mt-4 text-charcoal/70">
        In the meantime, feel free to browse our handmade collection or book a makeup service directly.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <Link
          href="/products"
          className="rounded bg-matte-gold px-6 py-3 text-white hover:bg-matte-gold/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-matte-gold"
        >
          Browse the Collection
        </Link>
        <Link
          href="/appointments"
          className="rounded border border-charcoal px-6 py-3 text-charcoal hover:bg-charcoal hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-matte-gold"
        >
          Book a Makeup Service
        </Link>
      </div>
    </main>
  );
}
