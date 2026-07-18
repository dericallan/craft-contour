import Link from "next/link";

import { apiFetch } from "@/lib/api-client";
import { formatCurrency } from "@/lib/format";
import type { PaginatedProducts, Service } from "@/lib/types";

const ENQUIRY_EMAIL = "hello@craftandcontour.example";

async function getFeaturedProducts() {
  try {
    const result = await apiFetch<PaginatedProducts>("/products?sort=newest&page_size=4&in_stock=true");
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

export default async function HomePage() {
  const [products, services] = await Promise.all([getFeaturedProducts(), getFeaturedServices()]);

  return (
    <main>
      {/* Hero */}
      <section className="bg-gradient-to-b from-warm-beige/40 to-ivory px-6 py-20 text-center">
        <h1 className="font-display text-4xl text-charcoal md:text-5xl">Craft &amp; Contour</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-charcoal/80">
          Handcrafted Creations. Beautiful Transformations.
        </p>
        <p className="mx-auto mt-2 max-w-xl text-charcoal/70">
          Artisan crochet, custom brooches, botanical bouquets, and bespoke candles — made by hand,
          made personal. Plus makeup artistry for your most beautiful moments.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/products"
            className="rounded bg-matte-gold px-6 py-3 text-white hover:bg-matte-gold/90"
          >
            Shop the Collection
          </Link>
          <Link
            href="/appointments"
            className="rounded border border-charcoal px-6 py-3 text-charcoal hover:bg-charcoal hover:text-white"
          >
            Book a Makeup Service
          </Link>
        </div>
      </section>

      {/* Featured products */}
      {products.length > 0 && (
        <section className="mx-auto max-w-6xl px-6 py-16">
          <div className="mb-8 flex items-center justify-between">
            <h2 className="font-display text-2xl text-charcoal md:text-3xl">New &amp; Handmade</h2>
            <Link href="/products" className="text-sm text-matte-gold hover:underline">
              View all products →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {products.map((product) => (
              <Link
                key={product.id}
                href={`/products/${product.id}`}
                className="rounded border border-warm-beige p-4 hover:border-matte-gold"
              >
                {product.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element -- arbitrary external URLs, no image CDN configured yet
                  <img
                    src={product.images[0].url}
                    alt={product.name}
                    className="mb-3 h-32 w-full rounded object-cover"
                  />
                ) : (
                  <div className="mb-3 flex h-32 w-full items-center justify-center rounded bg-warm-beige text-sm text-charcoal/50">
                    No image yet
                  </div>
                )}
                <h3 className="font-display text-base text-charcoal">{product.name}</h3>
                <p className="text-sm text-charcoal/80">{formatCurrency(product.price)}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Makeup services teaser */}
      {services.length > 0 && (
        <section className="bg-warm-beige/20 px-6 py-16">
          <div className="mx-auto max-w-4xl text-center">
            <h2 className="font-display text-2xl text-charcoal md:text-3xl">Makeup Services</h2>
            <p className="mx-auto mt-3 max-w-xl text-charcoal/70">
              Bespoke makeup artistry for weddings, portraits, and every occasion in between.
            </p>
            <ul className="mx-auto mt-8 grid max-w-2xl gap-3 sm:grid-cols-2">
              {services.slice(0, 4).map((service) => (
                <li
                  key={service.id}
                  className="rounded border border-warm-beige bg-white px-4 py-3 text-left"
                >
                  <div className="font-medium text-charcoal">{service.name}</div>
                  <div className="text-sm text-charcoal/70">
                    {service.duration_minutes} min · {formatCurrency(service.price)}
                  </div>
                </li>
              ))}
            </ul>
            <Link
              href="/appointments"
              className="mt-8 inline-block rounded bg-charcoal px-6 py-3 text-white hover:bg-charcoal/90"
            >
              Book an Appointment
            </Link>
          </div>
        </section>
      )}

      {/* Brand story */}
      <section className="bg-sage-green/10 px-6 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-2xl text-charcoal md:text-3xl">Handmade, With Intention</h2>
          <p className="mt-4 text-charcoal/80">
            Every piece at Craft &amp; Contour starts as an idea and ends in someone&apos;s hands — crocheted,
            shaped, arranged, or poured, one at a time. We keep our collections small so every detail stays
            personal, from the materials we choose to the finishing touch we add just for you.
          </p>
        </div>
      </section>

      {/* Enquiry / contact CTA */}
      <section className="px-6 py-16 text-center">
        <div className="mx-auto max-w-xl">
          <h2 className="font-display text-2xl text-charcoal md:text-3xl">Have Something Custom in Mind?</h2>
          <p className="mt-4 text-charcoal/70">
            From personalised brooches to bespoke candle scents, we love bringing your ideas to life. Tell
            us what you&apos;re picturing and we&apos;ll help you make it real.
          </p>
          <a
            href={`mailto:${ENQUIRY_EMAIL}`}
            className="mt-6 inline-block rounded border border-matte-gold px-6 py-3 text-matte-gold hover:bg-matte-gold hover:text-white"
          >
            Get in Touch
          </a>
        </div>
      </section>
    </main>
  );
}
