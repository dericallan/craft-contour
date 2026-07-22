import type { MetadataRoute } from "next";

import { apiFetch } from "@/lib/api-client";
import { SITE_URL } from "@/lib/site";
import type { PaginatedProducts } from "@/lib/types";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/products`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/appointments`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/enquire`, changeFrequency: "monthly", priority: 0.5 },
  ];

  try {
    const result = await apiFetch<PaginatedProducts>("/products?page_size=100&in_stock=true");
    const productRoutes: MetadataRoute.Sitemap = result.items.map((product) => ({
      url: `${SITE_URL}/products/${product.id}`,
      lastModified: product.updated_at,
      changeFrequency: "weekly",
      priority: 0.6,
    }));
    return [...staticRoutes, ...productRoutes];
  } catch {
    return staticRoutes;
  }
}
