import { useEffect, useState, type FormEvent } from "react";

import { useAuth } from "../auth/AuthContext";
import { ApiError } from "../lib/api-client";
import { formatCurrency } from "../lib/format";
import type {
  Category,
  PaginatedProducts,
  Product,
  ProductStatus,
} from "../lib/types";

interface VariantRow {
  name: string;
  sku: string;
  stock_quantity: number;
  price_delta: number;
}

interface ImageRow {
  url: string;
  sort_order: number;
}

const EMPTY_FORM = {
  categoryId: "",
  name: "",
  description: "",
  price: "",
  sku: "",
  stockQuantity: "0",
  lowStockThreshold: "5",
  status: "draft" as ProductStatus,
};

const PAGE_SIZE = 20;

export function ProductsPage() {
  const { authFetch } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState(EMPTY_FORM);
  const [variants, setVariants] = useState<VariantRow[]>([]);
  const [images, setImages] = useState<ImageRow[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  async function loadCategories() {
    try {
      setCategories(await authFetch<Category[]>("/categories"));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load categories.");
    }
  }

  async function loadProducts() {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), page_size: String(PAGE_SIZE) });
      if (query) params.set("q", query);
      const data = await authFetch<PaginatedProducts>(`/products?${params.toString()}`);
      setProducts(data.items);
      setTotal(data.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load products.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, query]);

  function resetForm() {
    setForm(EMPTY_FORM);
    setVariants([]);
    setImages([]);
    setEditingId(null);
  }

  function startEdit(product: Product) {
    setEditingId(product.id);
    setForm({
      categoryId: product.category_id,
      name: product.name,
      description: product.description ?? "",
      price: String(product.price),
      sku: product.sku,
      stockQuantity: String(product.stock_quantity),
      lowStockThreshold: String(product.low_stock_threshold),
      status: product.status,
    });
    setVariants(
      product.variants.map((v) => ({
        name: v.name,
        sku: v.sku,
        stock_quantity: v.stock_quantity,
        price_delta: v.price_delta,
      })),
    );
    setImages(product.images.map((img) => ({ url: img.url, sort_order: img.sort_order })));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    const payload = {
      category_id: form.categoryId,
      name: form.name,
      description: form.description || null,
      price: Number(form.price),
      sku: form.sku,
      stock_quantity: Number(form.stockQuantity),
      low_stock_threshold: Number(form.lowStockThreshold),
      status: form.status,
      variants,
      ...(editingId ? {} : { images }),
    };

    try {
      if (editingId) {
        await authFetch(`/products/${editingId}`, { method: "PATCH", body: JSON.stringify(payload) });
      } else {
        await authFetch("/products", { method: "POST", body: JSON.stringify(payload) });
      }
      resetForm();
      await loadProducts();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save product.");
    }
  }

  async function handleArchive(id: string) {
    setError(null);
    try {
      await authFetch(`/products/${id}`, { method: "DELETE" });
      await loadProducts();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to archive product.");
    }
  }

  function updateVariant(index: number, field: keyof VariantRow, value: string) {
    setVariants((rows) =>
      rows.map((row, i) =>
        i === index
          ? { ...row, [field]: field === "name" || field === "sku" ? value : Number(value) }
          : row,
      ),
    );
  }

  function updateImage(index: number, field: keyof ImageRow, value: string) {
    setImages((rows) =>
      rows.map((row, i) => (i === index ? { ...row, [field]: field === "url" ? value : Number(value) } : row)),
    );
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold text-charcoal">Products</h1>

      {error && (
        <p role="alert" className="mb-4 rounded bg-dusty-rose/20 px-3 py-2 text-sm text-charcoal">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mb-8 space-y-3 rounded border border-warm-beige p-4">
        <div className="flex flex-wrap gap-3">
          <label className="text-sm text-charcoal">
            Name
            <input
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="mt-1 block rounded border border-warm-beige px-3 py-2"
            />
          </label>
          <label className="text-sm text-charcoal">
            Category
            <select
              required
              value={form.categoryId}
              onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
              className="mt-1 block rounded border border-warm-beige px-3 py-2"
            >
              <option value="">Select a category</option>
              {categories.map((category) => (
                <optgroup key={category.id} label={category.name}>
                  <option value={category.id}>{category.name}</option>
                  {category.children.map((child) => (
                    <option key={child.id} value={child.id}>
                      {child.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="text-sm text-charcoal">
            SKU
            <input
              required
              value={form.sku}
              onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
              className="mt-1 block rounded border border-warm-beige px-3 py-2"
            />
          </label>
          <label className="text-sm text-charcoal">
            Price (₹)
            <input
              required
              type="number"
              step="0.01"
              value={form.price}
              onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
              className="mt-1 block w-28 rounded border border-warm-beige px-3 py-2"
            />
          </label>
          <label className="text-sm text-charcoal">
            Stock
            <input
              type="number"
              value={form.stockQuantity}
              onChange={(e) => setForm((f) => ({ ...f, stockQuantity: e.target.value }))}
              className="mt-1 block w-24 rounded border border-warm-beige px-3 py-2"
            />
          </label>
          <label className="text-sm text-charcoal">
            Low stock threshold
            <input
              type="number"
              value={form.lowStockThreshold}
              onChange={(e) => setForm((f) => ({ ...f, lowStockThreshold: e.target.value }))}
              className="mt-1 block w-24 rounded border border-warm-beige px-3 py-2"
            />
          </label>
          <label className="text-sm text-charcoal">
            Status
            <select
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ProductStatus }))}
              className="mt-1 block rounded border border-warm-beige px-3 py-2"
            >
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </label>
        </div>

        <label className="block text-sm text-charcoal">
          Description
          <textarea
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className="mt-1 block w-full rounded border border-warm-beige px-3 py-2"
          />
        </label>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <span className="text-sm text-charcoal">Variants</span>
            <button
              type="button"
              onClick={() => setVariants((rows) => [...rows, { name: "", sku: "", stock_quantity: 0, price_delta: 0 }])}
              className="text-sm text-matte-gold"
            >
              + Add variant
            </button>
          </div>
          {variants.map((variant, index) => (
            <div key={index} className="mb-2 flex flex-wrap gap-2">
              <input
                placeholder="Name"
                value={variant.name}
                onChange={(e) => updateVariant(index, "name", e.target.value)}
                className="rounded border border-warm-beige px-2 py-1 text-sm"
              />
              <input
                placeholder="SKU"
                value={variant.sku}
                onChange={(e) => updateVariant(index, "sku", e.target.value)}
                className="rounded border border-warm-beige px-2 py-1 text-sm"
              />
              <input
                type="number"
                placeholder="Stock"
                value={variant.stock_quantity}
                onChange={(e) => updateVariant(index, "stock_quantity", e.target.value)}
                className="w-20 rounded border border-warm-beige px-2 py-1 text-sm"
              />
              <input
                type="number"
                step="0.01"
                placeholder="₹ +/-"
                value={variant.price_delta}
                onChange={(e) => updateVariant(index, "price_delta", e.target.value)}
                className="w-24 rounded border border-warm-beige px-2 py-1 text-sm"
              />
              <button
                type="button"
                onClick={() => setVariants((rows) => rows.filter((_, i) => i !== index))}
                className="text-sm text-dusty-rose"
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        {!editingId && (
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-sm text-charcoal">Images (URL)</span>
              <button
                type="button"
                onClick={() => setImages((rows) => [...rows, { url: "", sort_order: rows.length }])}
                className="text-sm text-matte-gold"
              >
                + Add image
              </button>
            </div>
            {images.map((image, index) => (
              <div key={index} className="mb-2 flex flex-wrap gap-2">
                <input
                  placeholder="https://..."
                  value={image.url}
                  onChange={(e) => updateImage(index, "url", e.target.value)}
                  className="w-80 rounded border border-warm-beige px-2 py-1 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setImages((rows) => rows.filter((_, i) => i !== index))}
                  className="text-sm text-dusty-rose"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-3">
          <button type="submit" className="rounded bg-charcoal px-4 py-2 text-white">
            {editingId ? "Save changes" : "Add product"}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm} className="rounded border border-warm-beige px-4 py-2">
              Cancel
            </button>
          )}
        </div>
      </form>

      <input
        placeholder="Search products"
        value={query}
        onChange={(e) => {
          setPage(1);
          setQuery(e.target.value);
        }}
        className="mb-4 rounded border border-warm-beige px-3 py-2"
      />

      {isLoading ? (
        <p className="text-charcoal/70">Loading...</p>
      ) : products.length === 0 ? (
        <p className="text-charcoal/70">No products yet.</p>
      ) : (
        <>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-warm-beige text-charcoal/70">
                <th className="py-2">Name</th>
                <th className="py-2">SKU</th>
                <th className="py-2">Price</th>
                <th className="py-2">Stock</th>
                <th className="py-2">Status</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id} className="border-b border-warm-beige/50">
                  <td className="py-2">{product.name}</td>
                  <td className="py-2 text-charcoal/70">{product.sku}</td>
                  <td className="py-2">{formatCurrency(product.price)}</td>
                  <td className="py-2">{product.stock_quantity}</td>
                  <td className="py-2 capitalize">{product.status}</td>
                  <td className="py-2 text-right">
                    <button onClick={() => startEdit(product)} className="mr-3 text-matte-gold">
                      Edit
                    </button>
                    {product.status !== "archived" && (
                      <button onClick={() => handleArchive(product.id)} className="text-dusty-rose">
                        Archive
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 flex items-center gap-3 text-sm text-charcoal">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded border border-warm-beige px-3 py-1 disabled:opacity-40"
            >
              Previous
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded border border-warm-beige px-3 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}
