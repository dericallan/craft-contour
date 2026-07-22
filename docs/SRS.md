# Software Requirements Specification
## Craft & Contour

| | |
|---|---|
| **Version** | 1.3.0 |
| **Status** | Draft — foundation phase |
| **Owner** | Eric Allan |
| **Applies to** | Website, Android App, iOS App, Admin Dashboard, Backend API |

This SRS supersedes the starter doc set (`Craft_Contour_Docs_Starter.zip`). That zip is retained as historical input only; this document is the authoritative specification. Detailed reference material that would bloat this document lives in companion files and is linked from each section.

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Overall Description](#2-overall-description)
3. [System Features (Functional Requirements)](#3-system-features-functional-requirements)
4. [External Interface Requirements](#4-external-interface-requirements)
5. [Non-Functional Requirements](#5-non-functional-requirements)
6. [Data Requirements](#6-data-requirements)
7. [System Architecture](#7-system-architecture)
8. [Business Rules](#8-business-rules)
9. [User Stories & Acceptance Criteria](#9-user-stories--acceptance-criteria)
10. [Appendices](#10-appendices)

---

## 1. Introduction

### 1.1 Purpose
Defines the functional and non-functional requirements for Craft & Contour: a premium ecommerce platform selling handmade artisan products and offering professional makeup services, across web, Android, iOS, and an internal admin dashboard.

### 1.2 Scope
In scope for v1 (Phases 1–8, see [§8 Roadmap](Roadmap.md)):
- Customer-facing web storefront (Next.js)
- Android/iOS apps (Flutter) with product browsing, cart, checkout, order tracking
- Admin dashboard (React) for catalog, order, customer, and appointment management
- FastAPI backend serving all clients via a single REST API
- Payment processing, appointment booking, reviews, coupons, notifications

Also in scope, added post-launch (Phase 14, see [Roadmap](Roadmap.md)):
- AI image generation — customer-facing prompt-to-image tool on the homepage (§3.13)

Out of scope for v1 (tracked as Future Features, see [§10.4](#104-future-considerations)):
AI chatbot, recommendation engine, image search, voice assistant, WhatsApp automation beyond basic notifications, workshops module, loyalty program, international shipping/multi-currency.

### 1.3 Definitions, Acronyms, Abbreviations

| Term | Meaning |
|---|---|
| SRS | Software Requirements Specification |
| FR | Functional Requirement |
| NFR | Non-Functional Requirement |
| BR | Business Rule |
| US | User Story |
| SKU | Stock Keeping Unit — a unique product variant |
| JWT | JSON Web Token |
| RBAC | Role-Based Access Control |
| PII | Personally Identifiable Information |
| Service | A bookable makeup appointment offering (not a physical product) |

### 1.4 References
- [AI Development Handbook](AI_DEVELOPMENT_HANDBOOK.md)
- [API Specification](API.md)
- [Database Schema](Database.md)
- [Brand Guide](BrandGuide.md)
- Root project instructions: `craft-contour/CLAUDE.md`

### 1.5 Document Overview
Section 2 gives context and constraints. Section 3 is the functional core, organized by module with requirement IDs. Sections 4–6 cover interfaces, quality attributes, and data. Section 7 covers architecture. Sections 8–9 cover business logic and acceptance criteria. Section 10 holds appendices and open items.

---

## 2. Overall Description

### 2.1 Product Perspective

```
                    ┌─────────────────────┐
                    │   FastAPI Backend    │
                    │  (single REST API)   │
                    └──────────┬───────────┘
                               │
        ┌──────────────┬──────┴───────┬──────────────┐
        │              │              │               │
 ┌──────▼─────┐ ┌──────▼─────┐ ┌──────▼──────┐ ┌──────▼──────┐
 │  Website    │ │ Android App│ │  iOS App    │ │Admin Dashboard│
 │  (Next.js)  │ │ (Flutter)  │ │ (Flutter)   │ │   (React)    │
 └─────────────┘ └────────────┘ └─────────────┘ └──────────────┘
                               │
              ┌────────────────┼────────────────┐
        ┌─────▼─────┐  ┌───────▼──────┐  ┌───────▼──────┐
        │PostgreSQL │  │Cloud Storage │  │External APIs │
        │           │  │ (images)     │  │Payment/Email/│
        │           │  │              │  │  WhatsApp    │
        └───────────┘  └──────────────┘  └──────────────┘
```

All four clients are consumers of one backend — no client talks directly to the database or external services.

### 2.2 Product Functions (Summary)
Account management · Product catalog & search · Cart & checkout · Payments · Order tracking · Makeup service booking (appointments) · Inventory management · Customer management · Reviews · Coupons · Wishlist · Notifications · Admin operations · Analytics/reporting.

### 2.3 User Classes and Characteristics

| Class | Description | Access |
|---|---|---|
| Guest | Unauthenticated visitor | Browse, search, view products; cannot checkout or book |
| Customer | Registered buyer | Full storefront: cart, checkout, orders, appointments, reviews, wishlist |
| Admin (Staff) | Internal operator | Admin dashboard, scoped by role (e.g. Fulfillment, Support) |
| Super Admin | Full internal control | All admin functions + user/role management, settings |
| System/AI service (future) | Automated consumer of read APIs | Read-only, scoped API tokens |

### 2.4 Operating Environment
- Web: evergreen browsers (Chrome, Safari, Firefox, Edge — last 2 versions), mobile-first responsive down to 360px width.
- Mobile: Android 8+ (API 26+), iOS 15+.
- Backend: containerized (Docker), deployed to cloud hosting; PostgreSQL 15+.
- Admin: desktop-first responsive, evergreen browsers.

### 2.5 Design and Implementation Constraints
- Must follow the stack fixed in `CLAUDE.md`: Next.js (App Router) + Tailwind for web, Flutter for mobile, FastAPI + SQLAlchemy + Alembic for backend, PostgreSQL for data, JWT for auth, React for admin.
- REST only for v1 — no GraphQL.
- No images stored in the repository or on the app server — cloud object storage only.
- All schema changes via Alembic migrations — no direct production schema edits.
- Secrets via environment variables only — never committed.

### 2.6 Assumptions and Dependencies
- A third-party payment gateway supporting cards + local payment methods will be selected before Phase 5 (Payments) — see [Open Issues](#104-future-considerations).
- Email delivery via a transactional email provider (e.g. SES/SendGrid — TBD).
- WhatsApp notifications depend on WhatsApp Business API access being provisioned before Phase 9.
- Single currency, single region (South Africa-first, per brand context) for v1; multi-currency is a future feature.

---

## 3. System Features (Functional Requirements)

Each module lists requirements as `FR-<MODULE>-<seq>` with priority: **P0** (must-have for launch), **P1** (should-have), **P2** (nice-to-have).

### 3.1 Authentication & Authorization
| ID | Requirement | Priority |
|---|---|---|
| FR-AUTH-001 | Users register with email + password; password hashed (bcrypt/argon2), never stored/logged in plaintext | P0 |
| FR-AUTH-002 | Users log in with email + password and receive a JWT access token + refresh token | P0 |
| FR-AUTH-003 | Users can reset password via emailed time-limited token | P0 |
| FR-AUTH-004 | Social login via Google | P1 |
| FR-AUTH-005 | Social login via Apple (required for iOS App Store compliance if any social login is offered) | P1 |
| FR-AUTH-006 | RBAC distinguishes Customer, Admin, Super Admin; enforced on every protected endpoint | P0 |
| FR-AUTH-007 | Refresh tokens are revocable (logout invalidates server-side) | P0 |
| FR-AUTH-008 | Accounts lock temporarily after repeated failed login attempts | P1 |

### 3.2 Product Catalog & Categories
| ID | Requirement | Priority |
|---|---|---|
| FR-PROD-001 | Products belong to exactly one primary category (Crochet, Handmade Gifts, Candles, Home Decor, Artificial Flowers, Gift Hampers); categories may nest one level for future growth | P0 |
| FR-PROD-002 | Product has: name, description, price, SKU, images (1..n), stock quantity, status (draft/active/archived) | P0 |
| FR-PROD-003 | Products may have variants (e.g. size, color, scent) each with its own SKU and stock | P1 |
| FR-PROD-004 | Customers can search products by keyword | P0 |
| FR-PROD-005 | Customers can filter by category, price range, availability | P0 |
| FR-PROD-006 | Customers can sort by price, newest, popularity | P1 |
| FR-PROD-007 | Product detail page shows related products | P2 |
| FR-PROD-008 | Out-of-stock products are visibly marked and non-purchasable (see BR-001) | P0 |

### 3.3 Cart & Wishlist
| ID | Requirement | Priority |
|---|---|---|
| FR-CART-001 | Guests can add items to a session-based cart | P0 |
| FR-CART-002 | Cart persists to the account on login/registration (guest cart merge) | P1 |
| FR-CART-003 | Customers can update quantity or remove items from cart | P0 |
| FR-CART-004 | Cart revalidates stock and price at checkout time | P0 |
| FR-CART-005 | Customers can save products to a wishlist for later | P1 |

### 3.4 Checkout, Orders & Payments
| ID | Requirement | Priority |
|---|---|---|
| FR-ORD-001 | Checkout collects/confirms shipping address, contact info, order summary | P0 |
| FR-ORD-002 | Customers can apply a valid coupon code at checkout | P1 |
| FR-ORD-003 | Payment is processed via an integrated payment gateway before order confirmation | P0 |
| FR-ORD-004 | Order is created only after payment success is confirmed by the gateway (webhook or callback) | P0 |
| FR-ORD-005 | Customers receive an order confirmation (email, and in-app) | P0 |
| FR-ORD-006 | Customers can view order history and current order status | P0 |
| FR-ORD-007 | Order statuses: `pending`, `paid`, `processing`, `shipped`, `delivered`, `cancelled`, `refunded` | P0 |
| FR-ORD-008 | Customers can request cancellation before shipment (see BR-005) | P1 |
| FR-ORD-009 | Admin can update order status and add tracking info | P0 |
| FR-ORD-010 | Failed/declined payments leave no order created and surface a clear error to the customer | P0 |

### 3.5 Makeup Services & Appointments
| ID | Requirement | Priority |
|---|---|---|
| FR-APPT-001 | Admin defines bookable services (name, description, duration, price) — distinct from physical products, no inventory tracking | P0 |
| FR-APPT-002 | Customers can view available time slots for a service | P0 |
| FR-APPT-003 | Customers can book, view, and cancel their own appointments | P0 |
| FR-APPT-004 | System prevents overlapping bookings for the same time slot (see BR-002) | P0 |
| FR-APPT-005 | Customers and admin receive appointment confirmation and reminder notifications | P1 |
| FR-APPT-006 | Admin can view/manage a calendar of all appointments | P0 |
| FR-APPT-007 | Admin can block out unavailable dates/times | P1 |

### 3.6 Inventory Management
| ID | Requirement | Priority |
|---|---|---|
| FR-INV-001 | Stock quantity decrements on order confirmation, restores on cancellation/refund before shipment | P0 |
| FR-INV-002 | Admin can manually adjust stock with a reason/audit note | P0 |
| FR-INV-003 | Admin receives low-stock alerts below a configurable threshold | P1 |
| FR-INV-004 | Stock changes are logged (who, when, delta, reason) | P1 |

### 3.7 Customers (Admin-facing)
| ID | Requirement | Priority |
|---|---|---|
| FR-CUST-001 | Admin can view customer list, profile, order history, appointment history | P0 |
| FR-CUST-002 | Admin can search/filter customers | P1 |
| FR-CUST-003 | Admin can add internal notes to a customer profile | P2 |

### 3.8 Reviews
| ID | Requirement | Priority |
|---|---|---|
| FR-REV-001 | Customers can leave a rating (1–5) + text review only for products/services they purchased (see BR-003) | P0 |
| FR-REV-002 | Reviews display on the product detail page with average rating | P0 |
| FR-REV-003 | Admin can moderate (hide/remove) reviews that violate content policy | P1 |

### 3.9 Coupons & Promotions
| ID | Requirement | Priority |
|---|---|---|
| FR-COUP-001 | Admin can create coupons: fixed amount or percentage, expiry date, usage limit | P1 |
| FR-COUP-002 | Expired or exhausted coupons are rejected at checkout (see BR-004) | P1 |
| FR-COUP-003 | Coupons can be scoped to categories or minimum order value | P2 |

### 3.10 Notifications
| ID | Requirement | Priority |
|---|---|---|
| FR-NOTIF-001 | System sends transactional emails: order confirmation, shipping update, appointment confirmation/reminder, password reset | P0 |
| FR-NOTIF-002 | In-app notification center shows order/appointment status changes | P1 |
| FR-NOTIF-003 | WhatsApp notifications for order/appointment updates (future feature, architecture must accommodate) | P2 |

### 3.11 Admin Dashboard
| ID | Requirement | Priority |
|---|---|---|
| FR-ADM-001 | Dashboard home shows key metrics: today's orders, revenue, pending appointments, low stock count | P1 |
| FR-ADM-002 | Full CRUD for products, categories, coupons, services | P0 |
| FR-ADM-003 | Order management: view, update status, view payment status | P0 |
| FR-ADM-004 | Appointment calendar management | P0 |
| FR-ADM-005 | Customer management (read + notes) | P0 |
| FR-ADM-006 | Reports: sales by period, top products, appointment volume | P1 |
| FR-ADM-007 | Role-based UI — Super Admin sees settings/user management, Staff roles see scoped modules | P1 |
| FR-ADM-008 | Settings: store info, tax/shipping config, notification templates | P2 |

### 3.12 Analytics & Reporting
| ID | Requirement | Priority |
|---|---|---|
| FR-ANL-001 | Track core ecommerce events (product view, add-to-cart, checkout start, purchase) for internal reporting | P1 |
| FR-ANL-002 | Sales and appointment reports exportable as CSV | P2 |

### 3.13 AI Image Generation
| ID | Requirement | Priority |
|---|---|---|
| FR-AI-001 | Customer can submit a text prompt on the homepage to generate an AI image related to Craft & Contour's handmade goods | P1 |
| FR-AI-002 | Prompt submissions are rate-limited per user/IP to bound generation cost and abuse | P0 |
| FR-AI-003 | Prompts and generated images are moderated (rejecting disallowed content) before a result is shown or stored | P0 |
| FR-AI-004 | Generated images are written to cloud object storage, never the repo or app server, matching [§7.3](#73-technology-stack)'s existing storage rule | P1 |
| FR-AI-005 | Generation does not use or expose customer PII, order data, or catalog data as prompt context | P0 |
| FR-AI-006 | Guests (no account) can generate images; rate limiting is keyed to an anonymous session ID when unauthenticated (reuses the cart's existing `session_id` query-param convention — no cookies in this codebase), or the customer's user ID when logged in | P1 |

**Provider**: [Vercel AI Gateway](https://vercel.com/docs/ai-gateway), OpenAI-compatible REST endpoint (`POST {base_url}/images/generations`), authenticated via a static `AI_GATEWAY_API_KEY` env var — Vercel OIDC auto-refresh only applies to code actually running on Vercel (Next.js/Edge Functions), and this backend is a standalone FastAPI service with hosting decided separately (currently Railway), so it uses the Gateway's documented non-Vercel fallback instead. Still env-var only, no secret in code, per [AI Handbook §11](AI_DEVELOPMENT_HANDBOOK.md#11-environment--secrets). Model slug is a config value, not hardcoded across call sites, since Gateway slugs change over time. As of this decision: primary `google/imagen-4.0-generate-001`, fallback `bfl/flux-2-pro` via `providerOptions.gateway.models` (both image-only models on the same `/images/generations` response shape — deliberately not mixing in a chat-completions-style multimodal model, which returns images in a different response shape).

**Cost & abuse controls** (FR-AI-002): Gateway per-user rate limits configured in the Vercel dashboard (requests/day and concurrent-request caps, keyed to FR-AI-006's user identifier) as the primary control; a monthly budget alert is also configured in the dashboard as a backstop. App-level checks (prompt length cap, basic disallowed-term filter) run before the Gateway call as cheap defense in depth — not a replacement for provider-side safety filtering, which handles FR-AI-003.

**Audit** (reuses the existing analytics pattern, no new logging system): each generation request is recorded via the same `analytics_events` mechanism as [FR-ANL-001](#312-analytics--reporting) (event type, user/session ID, timestamp — never the prompt text or image itself, per FR-AI-005's no-PII rule and to avoid storing user-authored content unnecessarily).

---

## 4. External Interface Requirements

### 4.1 User Interfaces
- **Website**: responsive, mobile-first, App Router pages for storefront + account area. See [Brand Guide](BrandGuide.md) for visual system.
- **Mobile Apps**: Flutter, feature-first structure, shares design language with web but native navigation patterns (bottom tabs, native gestures).
- **Admin Dashboard**: React, desktop-first, data-table and form-heavy UI, sidebar navigation by module.

### 4.2 API Interfaces
All clients consume one versioned REST API (`/api/v1/...`). Full contract in [API Specification](API.md).

### 4.3 Hardware Interfaces
- Mobile apps use device camera/gallery for future review-photo uploads (P2, not v1).
- No other hardware dependencies.

### 4.4 Software Interfaces
| System | Purpose | Notes |
|---|---|---|
| Payment Gateway | Card + local payment processing | Provider TBD — see [Open Issues](#104-future-considerations) |
| Transactional Email Provider | Order/appointment/auth emails | Provider TBD |
| WhatsApp Business API | Order/appointment notifications | Phase 9+, not v1 blocking |
| Cloud Object Storage | Product images, media | e.g. S3-compatible bucket |
| OAuth Providers | Google/Apple login | FR-AUTH-004/005 |
| AI Image Generation Provider | Powers FR-AI-001 | Vercel AI Gateway (static API key auth), model TBD-at-implementation — see [§3.13](#313-ai-image-generation) |

### 4.5 Communication Interfaces
- HTTPS/TLS for all client-server traffic — no plaintext HTTP in any environment beyond local dev.
- Webhooks from payment gateway must be signature-verified before trusting payment status.

---

## 5. Non-Functional Requirements

| ID | Requirement | Target |
|---|---|---|
| NFR-PERF-001 | Storefront page load (LCP) | < 2s on 4G |
| NFR-PERF-002 | API p95 response time for read endpoints | < 300ms |
| NFR-PERF-003 | API p95 response time for write endpoints (checkout, booking) | < 800ms |
| NFR-SCALE-001 | Backend must scale horizontally (stateless API instances behind a load balancer) | — |
| NFR-SCALE-002 | Database designed with indexes on all foreign keys and common filter columns (see [Database Schema](Database.md)) | — |
| NFR-SEC-001 | All endpoints validate and sanitize input | — |
| NFR-SEC-002 | Passwords hashed with a modern algorithm (bcrypt/argon2), never logged | — |
| NFR-SEC-003 | JWT access tokens short-lived (≤15 min); refresh tokens rotated | — |
| NFR-SEC-004 | Role checks enforced server-side on every protected route, not just client-side | — |
| NFR-SEC-005 | Payment data never touches our servers directly — tokenized via gateway (PCI-DSS scope minimization) | — |
| NFR-AVAIL-001 | Target uptime | 99.5% |
| NFR-AVAIL-002 | Automated database backups | Daily, with tested restore procedure |
| NFR-A11Y-001 | WCAG 2.1 AA on customer-facing web | — |
| NFR-A11Y-002 | Minimum tap target size on mobile | 44x44px |
| NFR-USE-001 | Mobile-first responsive breakpoints | 360px, 768px, 1024px, 1440px |
| NFR-MAINT-001 | Modular architecture — feature modules independently testable | — |
| NFR-MAINT-002 | All schema changes via Alembic migrations, reversible | — |
| NFR-PORT-001 | Backend fully containerized (Docker); no host-specific assumptions | — |
| NFR-COMPL-001 | Customer PII handling complies with applicable data protection law (POPIA for South Africa) | — |

---

## 6. Data Requirements

### 6.1 Data Model Overview

```
users ──< addresses
users ──< orders ──< order_items >── products ──< product_images
users ──< appointments >── services
users ──< reviews >── products
users ──< carts ──< cart_items >── products
orders ──< payments
orders }── coupons
products }── categories
products ──< inventory_logs
users ──< notifications
```

Full DDL-level detail (columns, types, constraints, indexes) is in [Database Schema](Database.md) — kept separate because it changes independently of business requirements and is generated/verified against actual Alembic migrations.

### 6.2 Data Retention & Privacy
- Customer PII (name, email, address, phone) retained while account is active; deletion on account-deletion request within statutory timeframe.
- Payment data: never stored beyond a gateway reference/token.
- Reviews and order history retained indefinitely for business records unless deletion is legally required.

---

## 7. System Architecture

### 7.1 High-Level Architecture
See [§2.1 Product Perspective](#21-product-perspective) diagram — one FastAPI backend serves Website, Android, iOS, and Admin.

### 7.2 Component Breakdown
| Component | Responsibility |
|---|---|
| `frontend/` | Next.js storefront — SSR/SSG product pages, client-side cart/checkout flows |
| `mobile/` | Flutter apps (Android + iOS) — shares API contract with web |
| `admin/` | React admin dashboard — internal-only, behind admin auth |
| `backend/` | FastAPI — routers per module, service layer, SQLAlchemy models |
| `database/` | Alembic migrations, seed scripts |
| `scripts/` | One-off ops/dev scripts |
| `docs/` | This SRS, handbook, and reference docs |
| `.github/` | CI workflows |

### 7.3 Technology Stack
| Layer | Choice |
|---|---|
| Frontend | Next.js (App Router), TypeScript, Tailwind CSS |
| Mobile | Flutter (Dart), Provider/Riverpod |
| Admin | React |
| Backend | FastAPI (Python), async endpoints |
| ORM/Migrations | SQLAlchemy + Alembic |
| Database | PostgreSQL |
| Auth | JWT, RBAC |
| Storage | Cloud object storage (images/media) |
| Containerization | Docker |
| CI/CD | GitHub Actions (`.github/workflows`) |

### 7.4 Repository & Branch Structure
Folder layout matches the live repo (`docs/design/backend/frontend/mobile/admin/database/scripts/.github`). Git flow: `main` (production) ← `development` (integration) ← `feature/*` (one branch per module, currently: `authentication`, `products`, `orders`, `payment`, `mobile`, `admin`). Full workflow and conventions in the [AI Development Handbook](AI_DEVELOPMENT_HANDBOOK.md#4-git--branching-workflow).

---

## 8. Business Rules

| ID | Rule |
|---|---|
| BR-001 | A product cannot be purchased while stock quantity is 0 (out of stock) |
| BR-002 | Appointments cannot overlap for the same service/time slot |
| BR-003 | A customer may only review a product or service they have a completed order/appointment for |
| BR-004 | Coupons are rejected if expired or usage limit reached |
| BR-005 | Order cancellation by the customer is only permitted before the order ships |
| BR-006 | Stock decrements only occur on confirmed payment, never on cart addition |
| BR-007 | Refunds reverse the associated inventory decrement if the order had not yet shipped |
| BR-008 | Admin role changes require Super Admin privileges |
| BR-009 | A customer's cart is scoped to one currency/region (single-region v1 constraint, [§2.6](#26-assumptions-and-dependencies)) |

---

## 9. User Stories & Acceptance Criteria

Format: `US-<persona>-<seq>` with Given/When/Then acceptance criteria for P0 stories.

### 9.1 Customer

**US-CUST-001 — Browse and search products**
> As a customer, I can browse and search products so I can find items I want to buy.
- Given the storefront, when I search "candle", then I see products matching the term ranked by relevance.
- Given a category page, when I apply a price filter, then only matching products display.

**US-CUST-002 — Add to cart and checkout**
> As a customer, I can add products to my cart and complete checkout so I can purchase them.
- Given items in my cart, when I proceed to checkout and payment succeeds, then an order is created and I see a confirmation.
- Given an item goes out of stock before I pay, when I attempt checkout, then I'm blocked with a clear message (BR-001).

**US-CUST-003 — Track my order**
> As a customer, I can view my order status so I know when to expect delivery.
- Given a placed order, when I view order history, then I see its current status and, once shipped, tracking info.

**US-CUST-004 — Book a makeup appointment**
> As a customer, I can book a makeup service appointment at an available time slot.
- Given a service's available slots, when I book one, then it's reserved and no other customer can book the same slot (BR-002).

**US-CUST-005 — Leave a review**
> As a customer, I can review a product I purchased.
- Given a delivered order containing a product, when I submit a review, then it's saved and visible on the product page.
- Given I never purchased a product, when I attempt to review it, then I'm blocked (BR-003).

### 9.2 Admin

**US-ADMIN-001 — Manage products**
> As an admin, I can add/edit/archive products so the catalog stays accurate.
- Given the admin dashboard, when I create a product with required fields, then it appears in the live catalog (if status = active).

**US-ADMIN-002 — Fulfill orders**
> As an admin, I can update order status so customers stay informed.
- Given a paid order, when I mark it shipped with tracking info, then the customer is notified (FR-NOTIF-001).

**US-ADMIN-003 — Manage appointment calendar**
> As an admin, I can view and manage all bookings so I can plan my schedule.
- Given a day view, when I block out a time slot, then customers can no longer book it (FR-APPT-007).

**US-ADMIN-004 — Monitor inventory**
> As an admin, I can see low-stock items so I can restock in time.
- Given a product's stock drops below its threshold, when the threshold is crossed, then it appears on a low-stock alert list (FR-INV-003).

---

## 10. Appendices

### 10.1 Appendix A — API Specification
See [API.md](API.md) for full endpoint contract (paths, methods, request/response schemas, auth requirements, error formats).

### 10.2 Appendix B — Database Schema
See [Database.md](Database.md) for full table definitions.

### 10.3 Appendix C — Glossary
See [§1.3](#13-definitions-acronyms-abbreviations).

### 10.4 Future Considerations
Tracked as post-v1, not blocking Phase 1–8 delivery:
- AI chatbot, recommendation engine, image search, voice assistant (AI-ready hooks only in v1 — no implementation)
- Workshops module, loyalty program
- International shipping / multi-currency
- WhatsApp automation beyond basic notifications
- Payment gateway and email provider selection — **open decision, needed before Phase 5**
- AI image-generation provider: **decided** — Vercel AI Gateway ([§3.13](#313-ai-image-generation)); specific model slug is confirmed at implementation time, not fixed here. Scoped strictly to FR-AI-001–006, does not pull chatbot/recommendation/image-search/voice-assistant into scope

### 10.5 Change Log
| Version | Date | Change |
|---|---|---|
| 1.0.0 | 2026-07-08 | Initial complete SRS, supersedes starter doc zip |
| 1.1.0 | 2026-07-22 | Add §3.13 AI Image Generation (FR-AI-001–005) and Roadmap Phase 14; carved out of the Phase 13 hooks-only AI scope |
| 1.2.0 | 2026-07-22 | Decide Phase 14 provider: Vercel AI Gateway (OIDC auth); add FR-AI-006 (guest rate-limit identity), cost/abuse controls, and audit approach |
| 1.3.0 | 2026-07-22 | Implement backend endpoint (`POST /ai/images/generate`); correct §3.13 auth to static `AI_GATEWAY_API_KEY` (OIDC doesn't apply off-Vercel) and FR-AI-006 to the existing `session_id` query-param convention (no cookie in this codebase); Phase 14 storage backend is a Railway bucket |
