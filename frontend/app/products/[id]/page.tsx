import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import { formatCurrency } from "@/lib/format";
import { absoluteUrl } from "@/lib/site";
import type { Product } from "@/lib/types";

import { ProductImage } from "../../ProductImage";
import { AddToCartButton } from "./AddToCartButton";
import { ProductViewTracker } from "./ProductViewTracker";
import { ReviewsSection } from "./ReviewsSection";
import { WishlistToggle } from "./WishlistToggle";

interface ProductDetailPageProps {
  params: { id: string };
}

async function getProduct(id: string): Promise<Product | null> {
  try {
    return await apiFetch<Product>(`/products/${id}`);
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: ProductDetailPageProps): Promise<Metadata> {
  const product = await getProduct(params.id);
  if (!product) {
    return { title: "Product not found | Craft & Contour" };
  }

  const description = product.description ?? `${product.name} — handcrafted, from Craft & Contour.`;
  const imageUrl = product.images[0] ? absoluteUrl(product.images[0].url) : undefined;

  return {
    title: `${product.name} | Craft & Contour`,
    description,
    openGraph: {
      title: product.name,
      description,
      type: "website",
      images: imageUrl ? [{ url: imageUrl }] : undefined,
    },
  };
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const product = await getProduct(params.id);
  if (!product) {
    notFound();
  }

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description ?? undefined,
    image: product.images.map((image) => absoluteUrl(image.url)),
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: product.price.toFixed(2),
      availability:
        product.stock_quantity > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <ProductViewTracker productId={product.id} />
      <div className="grid gap-8 md:grid-cols-2">
        <div>
          {product.images.length > 0 ? (
            <div className="grid grid-cols-2 gap-2">
              {product.images.map((image) => (
                <div key={image.id} className="relative aspect-square overflow-hidden rounded bg-warm-beige">
                  <ProductImage url={image.url} alt={product.name} sizes="(min-width: 768px) 25vw, 50vw" />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center rounded bg-warm-beige text-charcoal/50">
              No image yet
            </div>
          )}
        </div>
        <div>
          <h1 className="font-display text-3xl text-charcoal">{product.name}</h1>
          <p className="mt-2 text-2xl text-charcoal">{formatCurrency(product.price)}</p>
          {product.stock_quantity === 0 ? (
            <span className="mt-2 inline-block rounded bg-dusty-rose/20 px-3 py-1 text-sm text-charcoal">
              Out of stock
            </span>
          ) : (
            <span className="mt-2 inline-block rounded bg-sage-green/20 px-3 py-1 text-sm text-charcoal">
              In stock
            </span>
          )}
          {product.description && <p className="mt-4 text-charcoal/80">{product.description}</p>}

          <AddToCartButton productId={product.id} disabled={product.stock_quantity === 0} />
          <WishlistToggle productId={product.id} />

          {product.variants.length > 0 && (
            <div className="mt-6">
              <h2 className="mb-2 font-display text-lg text-charcoal">Options</h2>
              <ul className="space-y-1 text-sm text-charcoal/80">
                {product.variants.map((variant) => (
                  <li key={variant.id}>
                    {variant.name} —{" "}
                    {variant.stock_quantity > 0 ? `${variant.stock_quantity} in stock` : "Out of stock"}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <ReviewsSection productId={product.id} averageRating={product.average_rating} />
    </main>
  );
}
