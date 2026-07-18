"use client";

import { useEffect } from "react";

import { trackEvent } from "@/lib/analytics";

interface ProductViewTrackerProps {
  productId: string;
}

export function ProductViewTracker({ productId }: ProductViewTrackerProps) {
  useEffect(() => {
    trackEvent("product_view", { product_id: productId });
  }, [productId]);

  return null;
}
