import Image from "next/image";
import Link from "next/link";

import { formatCurrency } from "@/lib/format";
import type { Product } from "@/lib/types";

const FOCUS_RING =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-matte-gold";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const image = product.images[0];

  return (
    <Link
      href={`/products/${product.id}`}
      className={`rounded-xl bg-white p-4 shadow-sm transition hover:shadow-md ${FOCUS_RING}`}
    >
      <div className="relative mb-3 h-32 w-full overflow-hidden rounded-lg bg-warm-beige">
        {image ? (
          image.url.startsWith("/") ? (
            <Image
              src={image.url}
              alt={product.name}
              fill
              sizes="(min-width: 768px) 200px, 50vw"
              className="object-cover"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- arbitrary external URLs, no image CDN configured yet
            <img src={image.url} alt={product.name} className="h-full w-full object-cover" />
          )
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-charcoal/50">
            No image yet
          </div>
        )}
      </div>
      <h3 className="font-display text-base text-charcoal">{product.name}</h3>
      <p className="text-sm text-charcoal/80">{formatCurrency(product.price)}</p>
    </Link>
  );
}
