# Database Schema — Craft & Contour

PostgreSQL, managed via SQLAlchemy models + Alembic migrations. No direct schema edits outside migrations (NFR-MAINT-002). Referenced by [SRS §6](SRS.md#6-data-requirements).

Conventions: every table has `id UUID PK`, `created_at`, `updated_at` (timestamptz). FKs indexed. Soft-delete via `status`/`deleted_at` where noted rather than hard delete, to preserve order/review history.

## users
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| email | text UNIQUE NOT NULL | indexed |
| password_hash | text | null if OAuth-only |
| full_name | text | |
| phone | text | |
| role | enum(customer, admin, super_admin) | default customer |
| oauth_provider | enum(google, apple, null) | |
| oauth_id | text | |
| is_active | boolean | default true, false = locked (FR-AUTH-008) |
| created_at / updated_at | timestamptz | |

## refresh_tokens
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK → users | indexed |
| token_hash | text UNIQUE NOT NULL | SHA-256 hash of the opaque refresh token, raw value never stored (FR-AUTH-002) |
| expires_at | timestamptz NOT NULL | |
| revoked_at | timestamptz | nullable, set on logout or rotation (FR-AUTH-007) |
| created_at | timestamptz | |

## password_reset_tokens
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK → users | indexed |
| token_hash | text UNIQUE NOT NULL | SHA-256 hash of the opaque reset token (FR-AUTH-003) |
| expires_at | timestamptz NOT NULL | |
| used_at | timestamptz | nullable, set once consumed (single-use) |
| created_at | timestamptz | |

## addresses
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK → users | indexed |
| label | text | e.g. "Home" |
| line1, line2, city, region, postal_code, country | text | |
| is_default | boolean | |

## categories
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| parent_id | uuid FK → categories, nullable | one level of nesting (FR-PROD-001) |
| name | text NOT NULL | |
| slug | text UNIQUE | |

## products
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| category_id | uuid FK → categories | indexed |
| name | text NOT NULL | |
| slug | text UNIQUE | |
| description | text | |
| price | numeric(10,2) NOT NULL | |
| sku | text UNIQUE | |
| stock_quantity | integer NOT NULL | default 0 |
| low_stock_threshold | integer | default 5, FR-INV-003 |
| status | enum(draft, active, archived) | indexed |
| created_at / updated_at | timestamptz | |

## product_variants
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| product_id | uuid FK → products | indexed |
| name | text | e.g. "Large / Red" |
| sku | text UNIQUE | |
| stock_quantity | integer NOT NULL | |
| price_delta | numeric(10,2) | default 0, added to base price |

## product_images
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| product_id | uuid FK → products | indexed |
| url | text NOT NULL | cloud storage URL, not local file |
| sort_order | integer | |

## inventory_logs
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| product_id | uuid FK → products | indexed |
| delta | integer NOT NULL | positive/negative |
| reason | text | e.g. "order #123", "manual adjustment" |
| actor_user_id | uuid FK → users, nullable | admin who made manual change |
| created_at | timestamptz | |

## carts
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK → users, nullable | null for guest carts |
| session_id | text | for guest carts, indexed |
| created_at / updated_at | timestamptz | |

## cart_items
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| cart_id | uuid FK → carts | indexed |
| product_id | uuid FK → products | |
| variant_id | uuid FK → product_variants, nullable | |
| quantity | integer NOT NULL | |

## orders
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK → users | indexed |
| status | enum(pending, paid, processing, shipped, delivered, cancelled, refunded) | indexed, FR-ORD-007 |
| subtotal, discount_total, shipping_total, total | numeric(10,2) | |
| coupon_id | uuid FK → coupons, nullable | |
| shipping_address_id | uuid FK → addresses | |
| tracking_number | text | nullable |
| created_at / updated_at | timestamptz | |

## order_items
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| order_id | uuid FK → orders | indexed |
| product_id | uuid FK → products | |
| variant_id | uuid FK → product_variants, nullable | |
| quantity | integer NOT NULL | |
| unit_price | numeric(10,2) NOT NULL | price at time of purchase, immutable |

## payments
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| order_id | uuid FK → orders | indexed |
| gateway | text | provider name (TBD) |
| gateway_reference | text UNIQUE | token/id from gateway, never raw card data (NFR-SEC-005) |
| status | enum(pending, succeeded, failed, refunded) | |
| amount | numeric(10,2) | |
| created_at / updated_at | timestamptz | |

## services
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| name | text NOT NULL | e.g. "Bridal Makeup" |
| description | text | |
| duration_minutes | integer, nullable | null when the business hasn't set a duration yet; such services have no bookable slots (see BR below) |
| price | numeric(10,2) NOT NULL | |
| is_active | boolean | default true |

## appointments
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK → users | indexed |
| service_id | uuid FK → services | indexed |
| slot_start | timestamptz NOT NULL | |
| slot_end | timestamptz NOT NULL | |
| status | enum(booked, cancelled, completed) | |
| created_at / updated_at | timestamptz | |

Constraint: exclusion constraint (or unique index) preventing overlapping `[slot_start, slot_end)` ranges per `service_id` — enforces BR-002 at the DB layer, not just application logic.

## reviews
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK → users | indexed |
| product_id | uuid FK → products, nullable | exactly one of product_id/service_id set (check constraint) |
| service_id | uuid FK → services, nullable | |
| order_id | uuid FK → orders, nullable | set for product reviews — proves purchase, enforces BR-003 |
| appointment_id | uuid FK → appointments, nullable | set for service reviews — proves purchase, enforces BR-003 |
| rating | integer NOT NULL | 1–5, check constraint |
| text | text | |
| is_hidden | boolean | default false, admin moderation |
| created_at | timestamptz | |

Phase 10 implements product reviews (order_id path) end-to-end. Service reviews (appointment_id path) have schema support but no exposed endpoint yet — deferred until a service detail page exists to host them.

## coupons
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| code | text UNIQUE NOT NULL | |
| discount_type | enum(fixed, percentage) | |
| discount_value | numeric(10,2) | |
| min_order_value | numeric(10,2) | nullable |
| usage_limit | integer | nullable = unlimited |
| times_used | integer | default 0 |
| expires_at | timestamptz | nullable |
| is_active | boolean | default true |

## wishlists / wishlist_items
| Table | Columns |
|---|---|
| wishlists | `id, user_id FK → users (unique)` |
| wishlist_items | `id, wishlist_id FK, product_id FK, created_at` |

## notifications
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK → users | indexed |
| type | text | e.g. "order_shipped", "appointment_reminder" |
| payload | jsonb | |
| is_read | boolean | default false |
| created_at | timestamptz | |

## customer_notes (admin-facing)
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK → users | indexed, the customer |
| author_id | uuid FK → users | the admin who wrote it |
| note | text | |
| created_at | timestamptz | |

## analytics_events
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK → users, nullable | null for guests |
| event_type | text | product_view, add_to_cart, checkout_start, purchase |
| payload | jsonb | |
| created_at | timestamptz | indexed, for time-range reports |

---

## Indexing Summary (NFR-SCALE-002)
All FK columns indexed by default. Additional indexes: `products(status, category_id)`, `orders(user_id, status)`, `appointments(service_id, slot_start)`, `analytics_events(created_at)`, `users(email)`, `refresh_tokens(token_hash)`, `password_reset_tokens(token_hash)`.

## Migration Policy
Every schema change ships as an Alembic migration in `database/migrations/`, reversible (`downgrade()` implemented), reviewed before merge to `development`. No migration touches production data directly — data backfills are separate, reviewed scripts.
