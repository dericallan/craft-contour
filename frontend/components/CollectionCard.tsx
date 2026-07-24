import Link from "next/link";

import { ProductImage } from "@/app/ProductImage";
import type { Product } from "@/lib/types";

const FOCUS_RING =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-matte-gold";

interface CollectionCardProps {
  categoryName: string;
  product: Product;
}

export function CollectionCard({ categoryName, product }: CollectionCardProps) {
  const image = product.images[0];

  return (
    <Link
      href={`/products?category=${product.category_id}`}
      className={`group relative block overflow-hidden rounded-2xl bg-warm-beige ${FOCUS_RING}`}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden">
        <div className="relative h-full w-full transition-transform duration-500 group-hover:scale-105">
          {image ? (
            <ProductImage
              url={image.url}
              alt={categoryName}
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-charcoal/50">
              No image yet
            </div>
          )}
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-charcoal/75 via-charcoal/10 to-transparent" />
      </div>
      <div className="absolute inset-x-0 bottom-0 p-5">
        <h3 className="font-display text-xl text-white">{categoryName}</h3>
        <span className="mt-1 inline-block text-sm text-white/90 group-hover:underline">Explore →</span>
      </div>
    </Link>
  );
}
