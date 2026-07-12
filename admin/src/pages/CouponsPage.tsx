import { useEffect, useState, type FormEvent } from "react";

import { useAuth } from "../auth/AuthContext";
import { ApiError } from "../lib/api-client";
import { formatCurrency } from "../lib/format";
import type { Coupon, DiscountType } from "../lib/types";

const EMPTY_FORM = {
  code: "",
  discountType: "fixed" as DiscountType,
  discountValue: "",
  minOrderValue: "",
  usageLimit: "",
  expiresAt: "",
  isActive: true,
};

export function CouponsPage() {
  const { authFetch } = useAuth();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);

  async function loadCoupons() {
    setIsLoading(true);
    try {
      setCoupons(await authFetch<Coupon[]>("/admin/coupons"));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load coupons.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadCoupons();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
  }

  function startEdit(coupon: Coupon) {
    setEditingId(coupon.id);
    setForm({
      code: coupon.code,
      discountType: coupon.discount_type,
      discountValue: String(coupon.discount_value),
      minOrderValue: coupon.min_order_value !== null ? String(coupon.min_order_value) : "",
      usageLimit: coupon.usage_limit !== null ? String(coupon.usage_limit) : "",
      expiresAt: coupon.expires_at ? coupon.expires_at.slice(0, 10) : "",
      isActive: coupon.is_active,
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    const payload = {
      discount_type: form.discountType,
      discount_value: Number(form.discountValue),
      min_order_value: form.minOrderValue ? Number(form.minOrderValue) : null,
      usage_limit: form.usageLimit ? Number(form.usageLimit) : null,
      expires_at: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      is_active: form.isActive,
    };

    try {
      if (editingId) {
        await authFetch(`/admin/coupons/${editingId}`, { method: "PATCH", body: JSON.stringify(payload) });
      } else {
        await authFetch("/admin/coupons", {
          method: "POST",
          body: JSON.stringify({ ...payload, code: form.code }),
        });
      }
      resetForm();
      await loadCoupons();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save coupon.");
    }
  }

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold text-charcoal">Coupons</h1>

      {error && (
        <p role="alert" className="mb-4 rounded bg-dusty-rose/20 px-3 py-2 text-sm text-charcoal">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mb-6 flex flex-wrap items-end gap-3">
        <label className="text-sm text-charcoal">
          Code
          <input
            required
            disabled={!!editingId}
            value={form.code}
            onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
            className="mt-1 block rounded border border-warm-beige px-3 py-2 disabled:bg-warm-beige/30"
          />
        </label>
        <label className="text-sm text-charcoal">
          Type
          <select
            value={form.discountType}
            onChange={(e) => setForm((f) => ({ ...f, discountType: e.target.value as DiscountType }))}
            className="mt-1 block rounded border border-warm-beige px-3 py-2"
          >
            <option value="fixed">Fixed amount</option>
            <option value="percentage">Percentage</option>
          </select>
        </label>
        <label className="text-sm text-charcoal">
          Value
          <input
            required
            type="number"
            step="0.01"
            value={form.discountValue}
            onChange={(e) => setForm((f) => ({ ...f, discountValue: e.target.value }))}
            className="mt-1 block w-24 rounded border border-warm-beige px-3 py-2"
          />
        </label>
        <label className="text-sm text-charcoal">
          Min order value (₹)
          <input
            type="number"
            step="0.01"
            value={form.minOrderValue}
            onChange={(e) => setForm((f) => ({ ...f, minOrderValue: e.target.value }))}
            className="mt-1 block w-28 rounded border border-warm-beige px-3 py-2"
          />
        </label>
        <label className="text-sm text-charcoal">
          Usage limit
          <input
            type="number"
            value={form.usageLimit}
            onChange={(e) => setForm((f) => ({ ...f, usageLimit: e.target.value }))}
            className="mt-1 block w-24 rounded border border-warm-beige px-3 py-2"
          />
        </label>
        <label className="text-sm text-charcoal">
          Expires
          <input
            type="date"
            value={form.expiresAt}
            onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))}
            className="mt-1 block rounded border border-warm-beige px-3 py-2"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-charcoal">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
          />
          Active
        </label>
        <button type="submit" className="rounded bg-charcoal px-4 py-2 text-white">
          {editingId ? "Save changes" : "Add coupon"}
        </button>
        {editingId && (
          <button type="button" onClick={resetForm} className="rounded border border-warm-beige px-4 py-2">
            Cancel
          </button>
        )}
      </form>

      {isLoading ? (
        <p className="text-charcoal/70">Loading...</p>
      ) : coupons.length === 0 ? (
        <p className="text-charcoal/70">No coupons yet.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-warm-beige text-charcoal/70">
              <th className="py-2">Code</th>
              <th className="py-2">Discount</th>
              <th className="py-2">Used</th>
              <th className="py-2">Expires</th>
              <th className="py-2">Active</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody>
            {coupons.map((coupon) => (
              <tr key={coupon.id} className="border-b border-warm-beige/50">
                <td className="py-2">{coupon.code}</td>
                <td className="py-2">
                  {coupon.discount_type === "percentage"
                    ? `${coupon.discount_value}%`
                    : formatCurrency(coupon.discount_value)}
                </td>
                <td className="py-2">
                  {coupon.times_used}
                  {coupon.usage_limit !== null ? ` / ${coupon.usage_limit}` : ""}
                </td>
                <td className="py-2">{coupon.expires_at ? coupon.expires_at.slice(0, 10) : "—"}</td>
                <td className="py-2">{coupon.is_active ? "Yes" : "No"}</td>
                <td className="py-2 text-right">
                  <button onClick={() => startEdit(coupon)} className="text-matte-gold">
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
