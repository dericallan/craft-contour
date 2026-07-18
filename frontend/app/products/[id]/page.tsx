import { notFound } from "next/navigation";

import { apiFetch } from "@/lib/api-client";
import { formatCurrency } from "@/lib/format";
import type { Product } from "@/lib/types";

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

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const product = await getProduct(params.id);
  if (!product) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <ProductViewTracker productId={product.id} />
      <div className="grid gap-8 md:grid-cols-2">
        <div>
          {product.images.length > 0 ? (
            <div className="grid grid-cols-2 gap-2">
              {product.images.map((image) => (
                // eslint-disable-next-line @next/next/no-img-element -- arbitrary external URLs, no image CDN configured yet
                <img key={image.id} src={image.url} alt={product.name} className="rounded object-cover" />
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
