import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../auth/AuthContext";
import { ApiError } from "../lib/api-client";

export function ChangePasswordPage() {
  const { authFetch, logout } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation don't match.");
      return;
    }

    setIsSubmitting(true);
    try {
      await authFetch("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });
      // Changing the password revokes every session, including this one --
      // clear local state and send the user back through login.
      await logout();
      navigate("/login", { replace: true, state: { message: "Password changed. Please sign in again." } });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to change password.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold text-charcoal">Change Password</h1>

      {error && (
        <p role="alert" className="mb-4 rounded bg-dusty-rose/20 px-3 py-2 text-sm text-charcoal">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="max-w-sm space-y-3">
        <label className="block text-sm text-charcoal">
          Current password
          <input
            required
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="mt-1 block w-full rounded border border-warm-beige px-3 py-2"
          />
        </label>
        <label className="block text-sm text-charcoal">
          New password
          <input
            required
            type="password"
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="mt-1 block w-full rounded border border-warm-beige px-3 py-2"
          />
        </label>
        <label className="block text-sm text-charcoal">
          Confirm new password
          <input
            required
            type="password"
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="mt-1 block w-full rounded border border-warm-beige px-3 py-2"
          />
        </label>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded bg-charcoal px-4 py-2 text-white disabled:opacity-50"
        >
          {isSubmitting ? "Changing..." : "Change password"}
        </button>
      </form>
    </div>
  );
}
