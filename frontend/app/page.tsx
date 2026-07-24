import type { Metadata } from "next";
import Link from "next/link";

import { AiImageGenerator } from "./AiImageGenerator";
import { ProductCard } from "./ProductCard";
import { Reveal } from "./Reveal";
import { apiFetch } from "@/lib/api-client";
import { formatCurrency } from "@/lib/format";
import type { Category, PaginatedProducts, Product, Service } from "@/lib/types";

export const metadata: Metadata = {
  title: "Craft & Contour | Handmade Crochet, Candles, Bouquets & Makeup Artistry",
  description:
    "Handcrafted crochet accessories, custom brooches, artificial flower bouquets, and scented candles — plus personalised makeup artistry. Shop the collection or book a service, all made personal.",
  openGraph: {
    title: "Craft & Contour",
    description: "Handcrafted creations and makeup artistry, made personal.",
    type: "website",
  },
};

const FOCUS_RING =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-matte-gold";

const CURATED_COLLECTIONS = [
  "Crochet",
  "Scented Candles",
  "Artificial Flower Bouquets",
  "Custom Brooches & Accessories",
];

async function getFeaturedProducts() {
  try {
    const result = await apiFetch<PaginatedProducts>("/products?sort=newest&page_size=6&in_stock=true");
    return result.items;
  } catch {
    return [];
  }
}

async function getFeaturedServices() {
  try {
    return await apiFetch<Service[]>("/services");
  } catch {
    return [];
  }
}

async function getCuratedCollectionProducts(): Promise<Product[]> {
  try {
    const categories = await apiFetch<Category[]>("/categories");
    const matched = CURATED_COLLECTIONS.map((name) =>
      categories.find((category) => category.name === name)
    ).filter((category): category is Category => Boolean(category));

    const results = await Promise.all(
      matched.map((category) =>
        apiFetch<PaginatedProducts>(
          `/products?category=${category.id}&page_size=1&in_stock=true&sort=newest`
        ).catch(() => null)
      )
    );

    return results.flatMap((result) => result?.items ?? []);
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const [products, services, curatedProducts] = await Promise.all([
    getFeaturedProducts(),
    getFeaturedServices(),
    getCuratedCollectionProducts(),
  ]);

  return (
    <main>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-warm-beige/40 to-ivory px-6 py-24">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-sage-green/20 blur-3xl" />
          <div className="absolute -right-16 top-24 h-64 w-64 rounded-full bg-dusty-rose/25 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-2xl text-center">
          <p className="font-body text-sm uppercase tracking-[0.2em] text-matte-gold">Craft &amp; Contour</p>
          <h1 className="mt-3 font-display text-4xl text-charcoal md:text-5xl">
            Handcrafted Pieces, Made Personal
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-charcoal/80">
            From crochet accessories and custom brooches to botanical bouquets, bespoke candles, and
            makeup artistry — every piece and every appointment is shaped around you.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/products"
              className={`rounded bg-matte-gold px-6 py-3 text-white hover:bg-matte-gold/90 ${FOCUS_RING}`}
            >
              Explore the Collection
            </Link>
            <Link
              href="/appointments"
              className={`rounded border border-charcoal px-6 py-3 text-charcoal hover:bg-charcoal hover:text-white ${FOCUS_RING}`}
            >
              Book a Makeup Service
            </Link>
          </div>
        </div>
        <a
          href="#two-offerings"
          aria-label="Scroll down"
          className={`absolute bottom-6 left-1/2 -translate-x-1/2 animate-soft-pulse text-charcoal/50 hover:text-charcoal motion-reduce:animate-none ${FOCUS_RING}`}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </a>
      </section>

      {/* Two core offerings */}
      <section id="two-offerings" className="mx-auto max-w-5xl px-6 py-16">
        <Reveal>
          <h2 className="text-center font-display text-2xl text-charcoal md:text-3xl">
            Two Sides of Craft &amp; Contour
          </h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            <div className="rounded-2xl bg-sage-green/10 p-8">
              <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-sage-green" />
              <h3 className="mt-4 font-display text-xl text-charcoal">The Handmade Collection</h3>
              <p className="mt-3 text-charcoal/75">
                Crochet accessories, custom brooches, artificial flower bouquets, and bespoke candles —
                each piece shaped by hand, one at a time.
              </p>
              <Link
                href="/products"
                className={`mt-5 inline-block text-matte-gold hover:underline ${FOCUS_RING}`}
              >
                Explore the Collection →
              </Link>
            </div>
            <div className="rounded-2xl bg-dusty-rose/10 p-8">
              <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-dusty-rose" />
              <h3 className="mt-4 font-display text-xl text-charcoal">Makeup Services</h3>
              <p className="mt-3 text-charcoal/75">
                Personalised makeup artistry for weddings, portraits, and everyday moments that deserve a
                little extra glow.
              </p>
              <Link
                href="/appointments"
                className={`mt-5 inline-block text-matte-gold hover:underline ${FOCUS_RING}`}
              >
                Book a Service →
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Shop by collection */}
      {curatedProducts.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 py-16">
          <Reveal>
            <h2 className="mb-8 text-center font-display text-2xl text-charcoal md:text-3xl">
              Shop by Collection
            </h2>
            <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
              {curatedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </Reveal>
        </section>
      )}

      {/* Featured products */}
      {products.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 py-16">
          <Reveal>
            <div className="mb-8 flex items-center justify-between">
              <h2 className="font-display text-2xl text-charcoal md:text-3xl">New &amp; Handmade</h2>
              <Link href="/products" className={`text-sm text-matte-gold hover:underline ${FOCUS_RING}`}>
                View all products →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-6 md:grid-cols-3">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </Reveal>
        </section>
      )}

      {/* AI image generator */}
      <AiImageGenerator />

      {/* Makeup services teaser */}
      {services.length > 0 && (
        <section className="bg-warm-beige/20 px-6 py-16">
          <Reveal className="mx-auto max-w-4xl text-center">
            <h2 className="font-display text-2xl text-charcoal md:text-3xl">Makeup Services</h2>
            <p className="mx-auto mt-3 max-w-xl text-charcoal/70">
              Bespoke makeup artistry for weddings, portraits, and every occasion in between.
            </p>
            <ul className="mx-auto mt-8 grid max-w-2xl gap-4 sm:grid-cols-2">
              {services.slice(0, 4).map((service) => (
                <li key={service.id} className="rounded-xl bg-white p-5 text-left shadow-sm">
                  <div className="font-medium text-charcoal">{service.name}</div>
                  <div className="text-sm text-charcoal/70">
                    {service.duration_minutes != null && `${service.duration_minutes} min · `}
                    {formatCurrency(service.price)}
                  </div>
                  {service.description && (
                    <p className="mt-2 text-sm text-charcoal/70">{service.description}</p>
                  )}
                </li>
              ))}
            </ul>
            <Link
              href="/appointments"
              className={`mt-8 inline-block rounded bg-charcoal px-6 py-3 text-white hover:bg-charcoal/90 ${FOCUS_RING}`}
            >
              View Makeup Services
            </Link>
          </Reveal>
        </section>
      )}

      {/* Brand story */}
      <section className="bg-sage-green/10 px-6 py-16">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-2xl text-charcoal md:text-3xl">Handmade, With Intention</h2>
          <p className="mt-4 text-charcoal/80">
            Every piece at Craft &amp; Contour starts as an idea and ends in someone&apos;s hands —
            crocheted, shaped, arranged, or poured, one at a time. We keep our collections small so every
            detail stays personal, from the materials we choose to the finishing touch we add just for
            you. It&apos;s the same care we bring to every makeup appointment — thoughtful, unhurried, and
            made around you.
          </p>
        </Reveal>
      </section>

      {/* Custom enquiry CTA */}
      <section className="px-6 py-16 text-center">
        <Reveal className="mx-auto max-w-xl">
          <h2 className="font-display text-2xl text-charcoal md:text-3xl">Have Something Special in Mind?</h2>
          <p className="mt-4 text-charcoal/70">
            We love bringing custom ideas to life — a personalised crochet piece, a one-of-a-kind brooch,
            a bouquet made for a moment, a candle scented just for you, or makeup tailored to your day.
          </p>
          <Link
            href="/enquire"
            className={`mt-6 inline-block rounded border border-matte-gold px-6 py-3 text-matte-gold hover:bg-matte-gold hover:text-white ${FOCUS_RING}`}
          >
            Enquire About a Custom Piece
          </Link>
        </Reveal>
      </section>
    </main>
  );
}
