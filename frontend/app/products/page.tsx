import Link from "next/link";

import { ProductImage } from "../ProductImage";
import { apiFetch } from "@/lib/api-client";
import { formatCurrency } from "@/lib/format";
import type { Category, PaginatedProducts } from "@/lib/types";

interface ProductsPageProps {
  searchParams: {
    category?: string;
    min_price?: string;
    max_price?: string;
    in_stock?: string;
    q?: string;
    sort?: string;
    page?: string;
  };
}

async function getCategories(): Promise<Category[]> {
  return apiFetch<Category[]>("/categories");
}

async function getProducts(searchParams: ProductsPageProps["searchParams"]): Promise<PaginatedProducts> {
  const params = new URLSearchParams();
  if (searchParams.category) params.set("category", searchParams.category);
  if (searchParams.min_price) params.set("min_price", searchParams.min_price);
  if (searchParams.max_price) params.set("max_price", searchParams.max_price);
  if (searchParams.in_stock) params.set("in_stock", searchParams.in_stock);
  if (searchParams.q) params.set("q", searchParams.q);
  if (searchParams.sort) params.set("sort", searchParams.sort);
  if (searchParams.page) params.set("page", searchParams.page);

  return apiFetch<PaginatedProducts>(`/products?${params.toString()}`);
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const [categories, products] = await Promise.all([getCategories(), getProducts(searchParams)]);

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="mb-6 font-display text-3xl text-charcoal">Shop</h1>

      <form method="get" className="mb-8 flex flex-wrap gap-4">
        <input
          type="text"
          name="q"
          placeholder="Search products"
          defaultValue={searchParams.q ?? ""}
          className="rounded border border-warm-beige px-3 py-2"
        />
        <select
          name="category"
          defaultValue={searchParams.category ?? ""}
          className="rounded border border-warm-beige px-3 py-2"
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        <input
          type="number"
          name="min_price"
          placeholder="Min price"
          defaultValue={searchParams.min_price ?? ""}
          className="w-28 rounded border border-warm-beige px-3 py-2"
        />
        <input
          type="number"
          name="max_price"
          placeholder="Max price"
          defaultValue={searchParams.max_price ?? ""}
          className="w-28 rounded border border-warm-beige px-3 py-2"
        />
        <label className="flex items-center gap-2 text-sm text-charcoal">
          <input
            type="checkbox"
            name="in_stock"
            value="true"
            defaultChecked={searchParams.in_stock === "true"}
          />
          In stock only
        </label>
        <select
          name="sort"
          defaultValue={searchParams.sort ?? ""}
          className="rounded border border-warm-beige px-3 py-2"
        >
          <option value="">Newest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
        <button type="submit" className="rounded bg-charcoal px-4 py-2 text-white">
          Apply
        </button>
      </form>

      {products.items.length === 0 ? (
        <p className="text-charcoal/70">No products found.</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3">
          {products.items.map((product) => (
            <Link
              key={product.id}
              href={`/products/${product.id}`}
              className="rounded border border-warm-beige p-4 hover:border-matte-gold"
            >
              {product.images[0] && (
                <div className="relative mb-3 h-40 w-full overflow-hidden rounded bg-warm-beige">
                  <ProductImage
                    url={product.images[0].url}
                    alt={product.name}
                    sizes="(min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw"
                  />
                </div>
              )}
              <h2 className="font-display text-lg text-charcoal">{product.name}</h2>
              <p className="text-charcoal/80">{formatCurrency(product.price)}</p>
              {product.stock_quantity === 0 && (
                <span className="mt-1 inline-block rounded bg-dusty-rose/20 px-2 py-0.5 text-xs text-charcoal">
                  Out of stock
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
