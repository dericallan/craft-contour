import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";

import { ApiError } from "../lib/api-client";
import { useAuth } from "../auth/AuthContext";

export function LoginPage() {
  const { user, isLoading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const locationState = location.state as { from?: string; message?: string } | null;

  if (!isLoading && user) {
    return <Navigate to={locationState?.from ?? "/"} replace />;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login(email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to sign in.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-lg border border-warm-beige bg-white p-8 shadow-sm"
      >
        <h1 className="mb-6 text-2xl font-semibold text-charcoal">Craft & Contour Admin</h1>

        {locationState?.message && !error && (
          <p className="mb-4 rounded bg-sage-green/20 px-3 py-2 text-sm text-charcoal">
            {locationState.message}
          </p>
        )}

        {error && (
          <p role="alert" className="mb-4 rounded bg-dusty-rose/20 px-3 py-2 text-sm text-charcoal">
            {error}
          </p>
        )}

        <label className="mb-3 block text-sm text-charcoal">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1 w-full rounded border border-warm-beige px-3 py-2"
          />
        </label>

        <label className="mb-6 block text-sm text-charcoal">
          Password
          <input
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1 w-full rounded border border-warm-beige px-3 py-2"
          />
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded bg-charcoal px-4 py-2 text-white disabled:opacity-50"
        >
          {isSubmitting ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </div>
  );
}
