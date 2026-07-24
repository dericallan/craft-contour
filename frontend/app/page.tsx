import type { Metadata } from "next";
import Link from "next/link";

import { AiImageGenerator } from "./AiImageGenerator";
import { ProductImage } from "./ProductImage";
import { Reveal } from "./Reveal";
import { CollectionCard } from "@/components/CollectionCard";
import { LatestCarousel } from "@/components/LatestCarousel";
import { SectionHeading } from "@/components/SectionHeading";
import { ServiceCard } from "@/components/ServiceCard";
import { apiFetch } from "@/lib/api-client";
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

const CRAFT_STORY_STEPS = [
  { label: "The Idea", copy: "Every piece begins with a simple idea — a shape, a colour, a moment worth making by hand." },
  { label: "The Craft", copy: "Each creation is shaped by hand — crocheted, poured, or arranged, one at a time." },
  { label: "The Details", copy: "Small, considered details — a stitch, a scent, a finishing touch — made with care." },
  { label: "The Finished Piece", copy: "A piece finished not for a shelf, but for someone in particular." },
  { label: "Make It Yours", copy: "From our hands to yours — or tell us your idea, and we'll help bring it to life." },
];

interface CollectionEntry {
  categoryName: string;
  product: Product;
}

async function getFeaturedProducts() {
  try {
    // Temporary: "The Latest" is scoped to Artificial Flower Bouquets only, at the
    // business owner's request, until newly-added products should drive this again.
    const categories = await apiFetch<Category[]>("/categories");
    const bouquets = categories.find((category) => category.name === "Artificial Flower Bouquets");
    if (!bouquets) return [];

    const result = await apiFetch<PaginatedProducts>(
      `/products?category=${bouquets.id}&sort=newest&page_size=6&in_stock=true`
    );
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

async function getCuratedCollections(): Promise<CollectionEntry[]> {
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

    return matched
      .map((category, index) => {
        const product = results[index]?.items[0];
        return product ? { categoryName: category.name, product } : null;
      })
      .filter((entry): entry is CollectionEntry => Boolean(entry));
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const [products, services, collections] = await Promise.all([
    getFeaturedProducts(),
    getFeaturedServices(),
    getCuratedCollections(),
  ]);

  return (
    <main>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-warm-beige/40 to-ivory px-6 py-24 md:py-32">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-sage-green/20 blur-3xl" />
          <div className="absolute -right-16 top-24 h-64 w-64 rounded-full bg-dusty-rose/25 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-2xl text-center">
          <p className="font-body text-sm uppercase tracking-[0.2em] text-matte-gold">Craft &amp; Contour</p>
          <h1 className="mt-3 font-display text-5xl leading-tight text-charcoal md:text-6xl">
            Handcrafted pieces,
            <br />
            made personal.
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-charcoal/80">
            From crochet accessories and custom brooches to botanical bouquets, bespoke candles, and
            makeup artistry — every piece and every appointment is shaped around you.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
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
          href="#the-latest"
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

      {/* The Latest */}
      {products.length > 0 && (
        <section id="the-latest" className="py-16 md:py-20">
          <Reveal>
            <div className="px-6">
              <SectionHeading
                align="left"
                eyebrow="Fresh from the atelier"
                heading="The latest."
                supporting="Thoughtfully made, one creation at a time."
                className="mx-auto max-w-6xl"
              />
            </div>
            <div className="mt-10">
              <LatestCarousel products={products} />
            </div>
            <div className="mt-6 px-6 text-center">
              <Link href="/products" className={`text-sm text-matte-gold hover:underline ${FOCUS_RING}`}>
                View all products →
              </Link>
            </div>
          </Reveal>
        </section>
      )}

      {/* Two Sides of Craft & Contour */}
      <section className="mx-auto max-w-6xl px-6 py-16 md:py-20">
        <Reveal>
          <SectionHeading heading="Two ways to make a moment special." />
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            <div className="group relative overflow-hidden rounded-2xl">
              <div className="relative aspect-[4/3] max-h-[340px] w-full sm:aspect-[16/10]">
                <div className="absolute inset-0 transition-transform duration-500 group-hover:scale-105">
                  <ProductImage
                    url="/branding/floral-brooch.webp"
                    alt="The Handmade Collection"
                    sizes="(min-width: 640px) 50vw, 100vw"
                    objectPosition="50% 70%"
                  />
                </div>
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-charcoal/85 via-charcoal/20 to-transparent" />
              </div>
              <div className="absolute inset-x-0 bottom-0 p-8">
                <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-sage-green" />
                <h3 className="mt-3 font-display text-2xl text-white">The Handmade Collection</h3>
                <p className="mt-2 max-w-xs text-white/85">
                  Crochet accessories, custom brooches, artificial flower bouquets, and bespoke candles —
                  each piece shaped by hand, one at a time.
                </p>
                <Link
                  href="/products"
                  className={`mt-4 inline-block text-white underline-offset-4 hover:underline ${FOCUS_RING}`}
                >
                  Explore the Collection →
                </Link>
              </div>
            </div>

            <div className="group relative overflow-hidden rounded-2xl">
              <div className="relative aspect-[4/3] max-h-[340px] w-full sm:aspect-[16/10]">
                <div className="absolute inset-0 transition-transform duration-500 group-hover:scale-105">
                  <ProductImage
                    url="/branding/beauty-experience.png"
                    alt="The Beauty Experience"
                    sizes="(min-width: 640px) 50vw, 100vw"
                  />
                </div>
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-charcoal/85 via-charcoal/20 to-transparent" />
              </div>
              <div className="absolute inset-x-0 bottom-0 p-8">
                <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-dusty-rose" />
                <h3 className="mt-3 font-display text-2xl text-white">The Beauty Experience</h3>
                <p className="mt-2 max-w-xs text-white/85">
                  Personalised makeup artistry for weddings, portraits, and everyday moments that deserve a
                  little extra glow.
                </p>
                <Link
                  href="/appointments"
                  className={`mt-4 inline-block text-white underline-offset-4 hover:underline ${FOCUS_RING}`}
                >
                  Book a Service →
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Shop by Collection */}
      {collections.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 py-16 md:py-20">
          <Reveal>
            <SectionHeading eyebrow="Explore" heading="Shop by Collection" />
            <div className="mt-10 grid grid-cols-2 gap-6 md:grid-cols-4">
              {collections.map(({ categoryName, product }) => (
                <CollectionCard key={product.id} categoryName={categoryName} product={product} />
              ))}
            </div>
          </Reveal>
        </section>
      )}

      {/* AI image generator */}
      <AiImageGenerator />

      {/* The Craft Story */}
      <section className="bg-sage-green/10 px-6 py-16 md:py-20">
        <Reveal className="mx-auto max-w-5xl">
          <SectionHeading eyebrow="Our process" heading="Every piece starts as an idea." />
          <ol className="mt-12 grid gap-8 sm:grid-cols-5">
            {CRAFT_STORY_STEPS.map((step, index) => (
              <li key={step.label} className="relative text-center sm:text-left">
                <span className="font-display text-sm text-matte-gold">{`0${index + 1}`}</span>
                <h3 className="mt-2 font-display text-lg text-charcoal">{step.label}</h3>
                <p className="mt-2 text-sm text-charcoal/70">{step.copy}</p>
              </li>
            ))}
          </ol>
        </Reveal>
      </section>

      {/* Makeup Services */}
      {services.length > 0 && (
        <section className="px-6 py-16 md:py-20">
          <Reveal className="mx-auto max-w-5xl text-center">
            <SectionHeading
              eyebrow="The Beauty Experience"
              heading="Makeup Services"
              supporting="Bespoke makeup artistry for weddings, portraits, and every occasion in between."
            />
            <ul className="mx-auto mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => (
                <li key={service.id}>
                  <ServiceCard service={service} />
                </li>
              ))}
            </ul>
            <Link
              href="/appointments"
              className={`mt-10 inline-block rounded bg-charcoal px-6 py-3 text-white hover:bg-charcoal/90 ${FOCUS_RING}`}
            >
              Book a Makeup Service
            </Link>
          </Reveal>
        </section>
      )}

      {/* Custom enquiry CTA */}
      <section className="bg-warm-beige/20 px-6 py-16 md:py-20 text-center">
        <Reveal className="mx-auto max-w-xl">
          <SectionHeading heading="Have an idea in mind? Let's create it together." />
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
