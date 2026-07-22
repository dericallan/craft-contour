# Development Roadmap

Matches `craft-contour/CLAUDE.md` § Development Order. One phase at a time — do not start a phase before its dependencies are done (see [AI Handbook §5.3](AI_DEVELOPMENT_HANDBOOK.md#53-phase-order)).

| Phase | Scope | Primary SRS modules | Branch |
|---|---|---|---|
| 1 | Foundation — repo structure, CI, environments | [§7](SRS.md#7-system-architecture) | `development` |
| 2 | Authentication | [§3.1](SRS.md#31-authentication--authorization) | `feature/authentication` |
| 3 | Database — core schema (users, products, categories, orders) | [Database.md](Database.md) | `development` |
| 4 | Admin dashboard shell + RBAC-gated navigation | [§3.11](SRS.md#311-admin-dashboard) | `feature/admin` |
| 5 | Products & Categories | [§3.2](SRS.md#32-product-catalog--categories) | `feature/products` |
| 6 | Orders & Cart | [§3.3–3.4](SRS.md#33-cart--wishlist) | `feature/orders` |
| 7 | Payments | [§3.4](SRS.md#34-checkout-orders--payments) | `feature/payment` |
| 8 | Notifications | [§3.10](SRS.md#310-notifications) | `development` |
| 9 | Appointments (makeup services) — P0 done (FR-APPT-001–004, 006); FR-APPT-005 (notifications) and FR-APPT-007 (block-out) deferred | [§3.5](SRS.md#35-makeup-services--appointments) | `feature/appointments` |
| 10 | Reviews — product reviews done (FR-REV-001/002, admin moderation FR-REV-003); service reviews have schema support but no endpoint yet (no service detail page to host them) | [§3.8](SRS.md#38-reviews) | `feature/reviews` |
| 11 | Analytics & Reports — event tracking (FR-ANL-001), admin dashboard metrics (FR-ADM-001), sales/appointment reports + CSV export (FR-ADM-006, FR-ANL-002), low-stock listing (FR-INV-003); admin customer management (FR-CUST-*) and manual stock adjustment (FR-INV-002/004) deferred, no phase covers them yet | [§3.12](SRS.md#312-analytics--reporting), [§3.11](SRS.md#311-admin-dashboard) | `feature/analytics` |
| 12 | Mobile apps (Android/iOS) — P0 slice done: auth, product browsing/search, cart (guest + merge-on-login), checkout, order history/detail/cancel. Wishlist, appointments, reviews, and native Razorpay payment are deferred to a later pass. Dart app code only — `mobile/android` and `mobile/ios` native scaffolding must be generated locally with `flutter create .` (Flutter SDK isn't available in the dev environment this was built in, so none of it has been run or built) | all customer-facing modules | `feature/mobile` |
| 13 | AI-ready hooks — documented in [Architecture.md](Architecture.md#ai-ready-architecture-phase-13--hooks-only-no-implementation): extension points for a future chatbot/recommendation engine/image search/voice assistant. No AI provider, SDK, or endpoint added — architecture only, per scope | [SRS §10.4](SRS.md#104-future-considerations) | `feature/ai-ready-hooks` |
| 14 | AI Image Generation — customer-facing prompt-to-image tool on the homepage (FR-AI-001–006): rate-limited, moderated, no PII/catalog/order data used as prompt context, images written to cloud object storage. Provider: Vercel AI Gateway (static API key auth), model slug confirmed at implementation time. Image storage: Railway bucket. First real AI provider dependency in the codebase; scoped strictly to this feature, does not open the door to the Phase 13 chatbot/recommendation/image-search/voice-assistant hooks | [SRS §3.13](SRS.md#313-ai-image-generation) | `feature/ai-image-generation` |

Launch gate: Phases 1–8 must be complete and meeting [Definition of Done](AI_DEVELOPMENT_HANDBOOK.md#52-definition-of-done) before Phase 9+ work begins in earnest, per `CLAUDE.md`'s "implement one feature at a time" and "never over-engineer" principles — appointments, reviews, analytics, and mobile parity extend the platform, they don't block a first commerce-only launch.

Open blocker: payment gateway and email provider selection needed before Phase 7 ([SRS §10.4](SRS.md#104-future-considerations)). Phase 14's provider (Vercel AI Gateway) is decided — see [SRS §3.13](SRS.md#313-ai-image-generation).
