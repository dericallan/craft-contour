# Architecture

Superseded by the [SRS](SRS.md) — kept as a short index so this filename stays a valid entry point.

- **System architecture & diagram**: [SRS §7](SRS.md#7-system-architecture)
- **Technology stack**: [SRS §7.3](SRS.md#73-technology-stack)
- **Repository/branch structure**: [SRS §7.4](SRS.md#74-repository--branch-structure), [AI Handbook §3–4](AI_DEVELOPMENT_HANDBOOK.md#3-repository-map)
- **Data model**: [SRS §6](SRS.md#6-data-requirements), full schema in [Database.md](Database.md)
- **API contract**: [API.md](API.md)

## AI-Ready Architecture (Phase 13 — hooks only, no implementation)

Scope: [SRS §10.4](SRS.md#104-future-considerations) lists an AI chatbot, recommendation engine, image search, and voice assistant as post-v1 features — "AI-ready hooks only in v1, no implementation." This section documents the extension points a future AI service would plug into. **No AI/ML provider, SDK, vector database, or endpoint is added by this phase** — everything below is either data the platform already collects, or a documented gap a later phase would need to fill.

**Principle**: AI modules must stay independent (`CLAUDE.md` § AI Integration) — no AI dependency exists anywhere in `backend/`, `frontend/`, `admin/`, or `mobile/` today, and none should be added until an AI phase is actually scheduled. Any future AI service is a *consumer* of the existing REST API — no GraphQL, no AI-only endpoints.

| Future feature | Hook it would use | Current state |
|---|---|---|
| Recommendation engine, chatbot personalization | `analytics_events` table (`product_view`, `add_to_cart`, `checkout_start`, `purchase`, JSONB payload, indexed by `created_at` — see [Database.md](Database.md)) | Captured today via `POST /analytics/events` (Phase 11). No batch export or read endpoint exists yet for an external service to consume it. |
| Any AI integration reading customer/catalog data | Scoped, read-only API access for a "system/AI" actor (already named in [SRS §2.3](SRS.md#23-user-classes-and-characteristics)) | Not implemented — `authentication/security.py` issues one JWT shape (`sub`, `role`) for every caller. A future phase would add a `scope` claim and a read-only-enforcing dependency alongside `require_role`, so an AI integration can never write. |
| Recommendation engine, image search | Product catalog (`GET /products`, `GET /products/{id}`, `GET /categories`) | Already public and returns price, stock, images, category, average rating. Images live in cloud object storage (never the repo/app server), so an image-search service would index the same URLs the API already returns. |
| Chatbot / voice assistant order status | Customer-scoped order/appointment history (`GET /orders`, `GET /orders/{id}`, `GET /appointments`) | Already implemented, gated by the customer's own JWT. A chatbot would need a customer-delegated token flow, which doesn't exist yet. |
| Review summarization / sentiment | `GET /products/{id}/reviews` (Phase 10) | Already public, no backend change needed to start. |

**Explicit non-goals for this phase**: no AI/ML provider or vector database chosen, no chatbot/recommendation/image-search/voice endpoint exists, no schema beyond what [Database.md](Database.md) already specifies. These remain open decisions for whichever future phase implements one of the SRS §10.4 features.

**Carve-out — Phase 14, AI Image Generation** ([SRS §3.13](SRS.md#313-ai-image-generation)): this is the one AI feature actually scheduled for implementation, and it does add a real provider dependency. It is scoped narrowly and does not relax the principle above for anything else:
- Touches only the prompt-to-image feature (FR-AI-001–005) — no chatbot, recommendation, image-search, or voice-assistant code is added under this phase.
- The provider is a consumer-facing generation call only; it never receives customer PII, order data, or catalog data (FR-AI-005).
- Provider: Vercel AI Gateway, called via its OpenAI-compatible REST endpoint (`POST https://ai-gateway.vercel.sh/v1/images/generations`) since the backend is Python, not Node — no Vercel AI SDK available. Auth is a static `AI_GATEWAY_API_KEY` env var (Vercel OIDC only auto-refreshes for code running on Vercel itself, which this backend is not). New backend module: `ai_images/` (`ai_gateway_client.py`, `storage.py`, `ai_image_service.py`, `ai_image_router.py`), following the same shape as `orders/razorpay_client.py`.
- Generated images are uploaded to a Railway S3-compatible bucket (`ai_images/storage.py`, `boto3`) and served back as a 24h presigned URL — not a permanently public URL, since content is user-prompted and unmoderated beyond FR-AI-003's basic checks.
- Rate limiting and budget alerts are configured in the Vercel dashboard (AI Gateway → Rate Limits / Usage & Budgets), keyed to FR-AI-006's per-user/session identifier — no bespoke rate-limiting service is built for this.
- Generation requests are recorded through the existing `analytics_events` mechanism (same table Phase 11 already added), not a new audit log.
