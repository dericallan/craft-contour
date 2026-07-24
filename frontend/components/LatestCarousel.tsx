"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { ProductImage } from "@/app/ProductImage";
import { formatCurrency } from "@/lib/format";
import type { Product } from "@/lib/types";

const FOCUS_RING =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-matte-gold";

interface LatestCarouselProps {
  products: Product[];
}

export function LatestCarousel({ products }: LatestCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  useEffect(() => {
    const node = trackRef.current;
    if (!node) return;

    function updateScrollState() {
      if (!node) return;
      setCanScrollPrev(node.scrollLeft > 8);
      setCanScrollNext(node.scrollLeft + node.clientWidth < node.scrollWidth - 8);
    }

    updateScrollState();
    node.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);
    return () => {
      node.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [products.length]);

  function scrollByCard(direction: 1 | -1) {
    const node = trackRef.current;
    if (!node) return;
    node.scrollBy({ left: direction * node.clientWidth * 0.85, behavior: "smooth" });
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      scrollByCard(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      scrollByCard(-1);
    }
  }

  if (products.length === 0) return null;

  return (
    <div className="relative">
      <div
        ref={trackRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="The latest creations"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className={`flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth pb-4 motion-reduce:scroll-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*:first-child]:ml-6 [&>*:last-child]:mr-6 ${FOCUS_RING}`}
      >
        {products.map((product) => (
          <LatestCard key={product.id} product={product} />
        ))}
      </div>

      <button
        type="button"
        aria-label="Previous creation"
        onClick={() => scrollByCard(-1)}
        disabled={!canScrollPrev}
        className={`absolute left-2 top-[38%] hidden -translate-y-1/2 rounded-full bg-ivory/90 p-3 text-charcoal shadow-md transition hover:bg-ivory disabled:pointer-events-none disabled:opacity-0 md:block ${FOCUS_RING}`}
      >
        <ArrowIcon direction="left" />
      </button>
      <button
        type="button"
        aria-label="Next creation"
        onClick={() => scrollByCard(1)}
        disabled={!canScrollNext}
        className={`absolute right-2 top-[38%] hidden -translate-y-1/2 rounded-full bg-ivory/90 p-3 text-charcoal shadow-md transition hover:bg-ivory disabled:pointer-events-none disabled:opacity-0 md:block ${FOCUS_RING}`}
      >
        <ArrowIcon direction="right" />
      </button>
    </div>
  );
}

function LatestCard({ product }: { product: Product }) {
  const image = product.images[0];

  return (
    <Link
      href={`/products/${product.id}`}
      className={`group relative w-[70vw] max-w-[340px] shrink-0 snap-start overflow-hidden rounded-2xl bg-warm-beige sm:w-[42vw] sm:max-w-[300px] md:w-[30vw] md:max-w-[320px] lg:w-[24vw] lg:max-w-[340px] ${FOCUS_RING}`}
    >
      <p className="absolute left-4 top-4 z-10 rounded-full bg-ivory/90 px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.15em] text-matte-gold">
        New
      </p>
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <div className="relative h-full w-full transition-transform duration-500 group-hover:scale-105">
          {image ? (
            <ProductImage
              url={image.url}
              alt={product.name}
              sizes="(min-width: 1024px) 24vw, (min-width: 640px) 42vw, 70vw"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-charcoal/50">
              No image yet
            </div>
          )}
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-charcoal/60 via-transparent to-transparent" />
      </div>
      <div className="p-5">
        <h3 className="font-display text-xl text-charcoal">{product.name}</h3>
        {product.description && (
          <p className="mt-1 line-clamp-2 text-sm text-charcoal/70">{product.description}</p>
        )}
        <div className="mt-3 flex items-center justify-between">
          <span className="text-charcoal/90">{formatCurrency(product.price)}</span>
          <span className="text-sm text-matte-gold group-hover:underline">Explore →</span>
        </div>
      </div>
    </Link>
  );
}

function ArrowIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {direction === "left" ? <path d="M15 18l-6-6 6-6" /> : <path d="M9 6l6 6-6 6" />}
    </svg>
  );
}
