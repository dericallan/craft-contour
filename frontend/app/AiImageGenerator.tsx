"use client";

import { useState, type FormEvent } from "react";

import { ApiError, apiFetch } from "@/lib/api-client";
import { useAuth } from "@/lib/auth/AuthContext";
import { getCartSessionId } from "@/lib/cart-session";
import { Reveal } from "./Reveal";

const FOCUS_RING =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-matte-gold";

interface GenerateImageResponse {
  image_url: string;
}

export function AiImageGenerator() {
  const { user, authFetch } = useAuth();
  const [prompt, setPrompt] = useState("");
  const [status, setStatus] = useState<"idle" | "generating" | "success" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setStatus("generating");
    setMessage(null);
    try {
      const result = user
        ? await authFetch<GenerateImageResponse>("/ai/images/generate", {
            method: "POST",
            body: JSON.stringify({ prompt }),
          })
        : await apiFetch<GenerateImageResponse>("/ai/images/generate", {
            method: "POST",
            body: JSON.stringify({ prompt, session_id: getCartSessionId() }),
          });
      setImageUrl(result.image_url);
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setMessage(err instanceof ApiError ? err.message : "Couldn't generate an image. Try again.");
    }
  }

  return (
    <section className="mx-auto max-w-2xl px-6 py-16">
      <Reveal>
        <div className="text-center">
          <h2 className="font-display text-2xl text-charcoal md:text-3xl">Dream Up Your Own Craft</h2>
          <p className="mx-auto mt-3 max-w-xl text-charcoal/70">
            Describe a piece you can picture and we&apos;ll generate an image of it — a starting point for
            a custom enquiry, or just for fun.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8">
          <label htmlFor="ai-image-prompt" className="block text-sm text-charcoal">
            Describe your idea
          </label>
          <textarea
            id="ai-image-prompt"
            required
            maxLength={500}
            rows={3}
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="A hand-crocheted lavender-scented candle wrapped in dried botanicals"
            className="mt-1 w-full rounded border border-warm-beige px-3 py-2"
          />

          {message && (
            <p role="alert" className="mt-4 rounded bg-dusty-rose/20 px-3 py-2 text-sm text-charcoal">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={status === "generating" || prompt.trim().length === 0}
            className={`mt-4 rounded bg-matte-gold px-6 py-3 text-white hover:bg-matte-gold/90 disabled:opacity-50 ${FOCUS_RING}`}
          >
            {status === "generating" ? "Generating..." : "Generate Image"}
          </button>
        </form>

        {imageUrl && (
          <div className="mt-8 rounded-2xl bg-sage-green/10 p-6 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary presigned bucket URL, no image CDN configured yet */}
            <img src={imageUrl} alt={prompt} className="mx-auto max-h-96 rounded-lg object-contain" />
            <p className="mt-3 text-sm text-charcoal/60">This link expires in 24 hours.</p>
          </div>
        )}
      </Reveal>
    </section>
  );
}
