import { useEffect, useState, type FormEvent } from "react";

import { useAuth } from "../auth/AuthContext";
import { ApiError } from "../lib/api-client";
import type { Category, CategoryBase } from "../lib/types";

export function CategoriesPage() {
  const { authFetch } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadCategories() {
    setIsLoading(true);
    try {
      setCategories(await authFetch<Category[]>("/categories"));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load categories.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function resetForm() {
    setName("");
    setParentId("");
    setEditingId(null);
  }

  function startEdit(category: CategoryBase) {
    setEditingId(category.id);
    setName(category.name);
    setParentId(category.parent_id ?? "");
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      const body = JSON.stringify({ name, parent_id: parentId || null });
      if (editingId) {
        await authFetch(`/categories/${editingId}`, { method: "PATCH", body });
      } else {
        await authFetch("/categories", { method: "POST", body });
      }
      resetForm();
      await loadCategories();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save category.");
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      await authFetch(`/categories/${id}`, { method: "DELETE" });
      await loadCategories();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to delete category.");
    }
  }

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold text-charcoal">Categories</h1>

      {error && (
        <p role="alert" className="mb-4 rounded bg-dusty-rose/20 px-3 py-2 text-sm text-charcoal">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mb-6 flex flex-wrap items-end gap-3">
        <label className="text-sm text-charcoal">
          Name
          <input
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1 block rounded border border-warm-beige px-3 py-2"
          />
        </label>
        <label className="text-sm text-charcoal">
          Parent category
          <select
            value={parentId}
            onChange={(event) => setParentId(event.target.value)}
            className="mt-1 block rounded border border-warm-beige px-3 py-2"
          >
            <option value="">None (top level)</option>
            {categories
              .filter((category) => category.id !== editingId)
              .map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
          </select>
        </label>
        <button type="submit" className="rounded bg-charcoal px-4 py-2 text-white">
          {editingId ? "Save changes" : "Add category"}
        </button>
        {editingId && (
          <button type="button" onClick={resetForm} className="rounded border border-warm-beige px-4 py-2">
            Cancel
          </button>
        )}
      </form>

      {isLoading ? (
        <p className="text-charcoal/70">Loading...</p>
      ) : categories.length === 0 ? (
        <p className="text-charcoal/70">No categories yet.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-warm-beige text-charcoal/70">
              <th className="py-2">Name</th>
              <th className="py-2">Slug</th>
              <th className="py-2" />
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => (
              <CategoryRows
                key={category.id}
                category={category}
                onEdit={startEdit}
                onDelete={handleDelete}
              />
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function CategoryRows({
  category,
  onEdit,
  onDelete,
}: {
  category: Category;
  onEdit: (category: CategoryBase) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <>
      <CategoryRow category={category} indent={false} onEdit={onEdit} onDelete={onDelete} />
      {category.children.map((child) => (
        <CategoryRow key={child.id} category={child} indent onEdit={onEdit} onDelete={onDelete} />
      ))}
    </>
  );
}

function CategoryRow({
  category,
  indent,
  onEdit,
  onDelete,
}: {
  category: CategoryBase;
  indent: boolean;
  onEdit: (category: CategoryBase) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <tr className="border-b border-warm-beige/50">
      <td className={`py-2 ${indent ? "pl-6" : ""}`}>{category.name}</td>
      <td className="py-2 text-charcoal/70">{category.slug}</td>
      <td className="py-2 text-right">
        <button onClick={() => onEdit(category)} className="mr-3 text-matte-gold">
          Edit
        </button>
        <button onClick={() => onDelete(category.id)} className="text-dusty-rose">
          Delete
        </button>
      </td>
    </tr>
  );
}
