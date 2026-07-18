"use client";

import { useEffect, useState, type FormEvent } from "react";

import { ApiError, apiFetch } from "@/lib/api-client";
import { useAuth } from "@/lib/auth/AuthContext";
import type { Review } from "@/lib/types";

interface ReviewsSectionProps {
  productId: string;
  averageRating: number | null;
}

export function ReviewsSection({ productId, averageRating }: ReviewsSectionProps) {
  const { user, authFetch } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function loadReviews() {
    try {
      setReviews(await apiFetch<Review[]>(`/products/${productId}/reviews`));
    } catch {
      // Reviews are non-critical to the page; fail silently.
    }
  }

  useEffect(() => {
    void loadReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const hasReviewed = user ? reviews.some((r) => r.user_id === user.id) : false;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await authFetch(`/products/${productId}/reviews`, {
        method: "POST",
        body: JSON.stringify({ rating, text: text || null }),
      });
      setText("");
      await loadReviews();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to submit review.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="mt-10">
      <h2 className="mb-2 font-display text-xl text-charcoal">
        Reviews{averageRating !== null && <span className="ml-2 text-base text-charcoal/70">★ {averageRating}</span>}
      </h2>

      {error && (
        <p role="alert" className="mb-4 rounded bg-dusty-rose/20 px-3 py-2 text-sm text-charcoal">
          {error}
        </p>
      )}

      {user && !hasReviewed && (
        <form onSubmit={handleSubmit} className="mb-6 flex flex-col gap-3 rounded border border-warm-beige p-4">
          <label className="text-sm text-charcoal">
            Rating
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="mt-1 block w-20 rounded border border-warm-beige px-3 py-2"
            >
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-charcoal">
            Review
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="mt-1 block w-full rounded border border-warm-beige px-3 py-2"
              rows={3}
            />
          </label>
          <button
            type="submit"
            disabled={isSubmitting}
            className="self-start rounded bg-charcoal px-4 py-2 text-white disabled:opacity-50"
          >
            Submit review
          </button>
        </form>
      )}

      {reviews.length === 0 ? (
        <p className="text-charcoal/70">No reviews yet.</p>
      ) : (
        <ul className="space-y-4">
          {reviews.map((review) => (
            <li key={review.id} className="border-b border-warm-beige/50 pb-4">
              <div className="text-sm text-charcoal">★ {review.rating}</div>
              {review.text && <p className="mt-1 text-charcoal/80">{review.text}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
