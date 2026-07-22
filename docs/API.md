# API Specification — Craft & Contour

Base URL: `/api/v1`
Format: JSON over HTTPS. Auth: `Authorization: Bearer <JWT>` unless marked Public.
Referenced by [SRS §4.2](SRS.md#42-api-interfaces) and [§10.1](SRS.md#101-appendix-a--api-specification).

## Conventions

**Standard error shape**
```json
{
  "error": {
    "code": "OUT_OF_STOCK",
    "message": "Product is out of stock.",
    "details": {}
  }
}
```

**Pagination** (list endpoints): query params `page` (default 1), `page_size` (default 20, max 100). Response wraps results:
```json
{ "items": [], "page": 1, "page_size": 20, "total": 0 }
```

**HTTP status codes**: `200` OK, `201` Created, `204` No Content, `400` Validation error, `401` Unauthenticated, `403` Forbidden (role), `404` Not found, `409` Conflict (e.g. slot taken, stock changed), `422` Unprocessable entity, `500` Server error.

---

## /auth
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Create account. Body: `email, password, full_name` |
| POST | `/auth/login` | Public | Returns `access_token, refresh_token` |
| POST | `/auth/refresh` | Public (refresh token) | Rotate access token |
| POST | `/auth/logout` | Customer | Revoke refresh token |
| POST | `/auth/password-reset/request` | Public | Sends reset email |
| POST | `/auth/password-reset/confirm` | Public | Body: `token, new_password` |
| GET | `/auth/oauth/google` | Public | Google OAuth redirect (FR-AUTH-004) |
| GET | `/auth/oauth/apple` | Public | Apple OAuth redirect (FR-AUTH-005) |
| GET | `/auth/me` | Customer/Admin | Current user profile |
| POST | `/auth/change-password` | Customer/Admin | Body: `current_password, new_password`. Revokes all existing refresh tokens (re-login required everywhere) |

## /products
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/products` | Public | List, filterable by `category, min_price, max_price, in_stock, q, sort` |
| GET | `/products/{id}` | Public | Product detail incl. images, variants, avg rating |
| POST | `/products` | Admin | Create (FR-ADM-002) |
| PATCH | `/products/{id}` | Admin | Update |
| DELETE | `/products/{id}` | Admin | Archive (soft delete — status=archived) |
| POST | `/products/{id}/images` | Admin | Upload/attach image (cloud storage) |

## /categories
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/categories` | Public | List, nested one level |
| POST | `/categories` | Admin | Create |
| PATCH | `/categories/{id}` | Admin | Update |
| DELETE | `/categories/{id}` | Admin | Delete (blocked if products attached) |

## /cart
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/cart` | Public (session) / Customer | Current cart |
| POST | `/cart/items` | Public/Customer | Add item. Body: `product_id, variant_id?, quantity` |
| PATCH | `/cart/items/{item_id}` | Public/Customer | Update quantity |
| DELETE | `/cart/items/{item_id}` | Public/Customer | Remove item |
| POST | `/cart/merge` | Customer | Merge guest cart into account cart on login (FR-CART-002) |

## /orders
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/orders/checkout` | Customer | Validates stock/price, creates pending order, initiates payment (FR-ORD-003/004) |
| GET | `/orders` | Customer | My order history |
| GET | `/orders/{id}` | Customer/Admin | Order detail |
| POST | `/orders/{id}/cancel` | Customer | Only if status allows (BR-005) |
| GET | `/admin/orders` | Admin | All orders, filterable by status/date |
| PATCH | `/admin/orders/{id}/status` | Admin | Update status, add tracking (FR-ORD-009) |

## /payments
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/payments/webhook` | Signed webhook (gateway) | Payment gateway callback — verifies signature, updates order to `paid` |
| GET | `/orders/{id}/payment` | Customer/Admin | Payment status for an order |
| POST | `/orders/{id}/refund` | Admin | Trigger refund via gateway, reverses inventory if pre-shipment (BR-007) |

## /appointments
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/services` | Public | List active bookable services |
| GET | `/services/{id}/slots?date=` | Public | Available time slots for a service on a given date |
| GET | `/admin/services` | Admin | List all services, including inactive (FR-APPT-001) |
| POST | `/admin/services` | Admin | Create a service (FR-APPT-001) |
| PATCH | `/admin/services/{id}` | Admin | Update a service (FR-APPT-001) |
| POST | `/appointments` | Customer | Book. Body: `service_id, slot_start`. 409 if slot taken (BR-002) |
| GET | `/appointments` | Customer | My appointments |
| POST | `/appointments/{id}/cancel` | Customer | Cancel own appointment |
| GET | `/admin/appointments?date_from=&date_to=` | Admin | Full calendar view, filterable by date range |
| POST | `/admin/appointments/block` | Admin | Block out unavailable time (FR-APPT-007, not yet implemented) |

## /reviews
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/products/{id}/reviews` | Public | List reviews for a product |
| POST | `/products/{id}/reviews` | Customer | Body: `rating, text`. 403 if no verified purchase (BR-003) |
| DELETE | `/admin/reviews/{id}` | Admin | Moderate/remove |

## /coupons
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/coupons/validate` | Customer | Body: `code, cart_total`. Returns discount or 409 if invalid/expired (BR-004) |
| POST | `/admin/coupons` | Admin | Create |
| GET | `/admin/coupons` | Admin | List |
| PATCH | `/admin/coupons/{id}` | Admin | Update/deactivate |

## /wishlist
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/wishlist` | Customer | My wishlist |
| POST | `/wishlist/items` | Customer | Add product |
| DELETE | `/wishlist/items/{product_id}` | Customer | Remove product |

## /notifications
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/notifications` | Customer/Admin | In-app notification list |
| PATCH | `/notifications/{id}/read` | Customer/Admin | Mark read |

## /admin (dashboard, inventory, reports)
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/admin/dashboard` | Admin | Today's orders, revenue, pending appointments, low stock count (FR-ADM-001) |
| GET | `/admin/inventory/low-stock` | Admin | Products below threshold (FR-INV-003) |
| GET | `/admin/reports/sales?from=&to=` | Admin | Sales report: order count, revenue, top products by revenue (FR-ADM-006) |
| GET | `/admin/reports/appointments?from=&to=` | Admin | Appointment volume by status and service (FR-ADM-006) |
| GET | `/admin/reports/export?type=&from=&to=` | Admin | CSV export, `type` is `sales` or `appointments` (FR-ANL-002) |

Not yet implemented: `GET /admin/customers`, `GET /admin/customers/{id}`, `POST /admin/customers/{id}/notes` (FR-CUST-*) and `PATCH /admin/inventory/{product_id}` manual stock adjustment (FR-INV-002/004) — no Roadmap phase currently covers admin customer management or manual inventory adjustment.

## /analytics
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/analytics/events` | Public/Customer | Fire-and-forget event ingestion (product_view, add_to_cart, checkout_start, purchase — FR-ANL-001) |

---

## /ai
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/ai/images/generate` | Public/Customer | Generate an AI image from a text prompt (FR-AI-001–006); guests must pass `session_id` |

---

## Error Codes (non-exhaustive, extend as implemented)
| Code | HTTP | Meaning |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Request body failed schema validation |
| `UNAUTHENTICATED` | 401 | Missing/invalid token |
| `FORBIDDEN` | 403 | Authenticated but lacks role/ownership |
| `NOT_FOUND` | 404 | Resource doesn't exist |
| `OUT_OF_STOCK` | 409 | BR-001 |
| `SLOT_UNAVAILABLE` | 409 | BR-002 |
| `REVIEW_NOT_ELIGIBLE` | 403 | BR-003 |
| `REVIEW_ALREADY_EXISTS` | 409 | One review per customer per product |
| `COUPON_INVALID` | 409 | BR-004 |
| `CANCELLATION_NOT_ALLOWED` | 409 | BR-005 — order already shipped |
| `PAYMENT_FAILED` | 402/409 | Gateway declined |
| `SESSION_REQUIRED` | 400 | Guest request missing `session_id` (cart or AI image generation) |
| `PROMPT_REJECTED` | 422 | FR-AI-003 — prompt failed the app-level content filter |
| `GENERATION_UNAVAILABLE` | 503 | AI Gateway not configured in this environment |
| `GENERATION_FAILED` | 502 | AI Gateway request failed |

## Open Items
- Payment gateway provider undecided — webhook payload/signature scheme to be documented here once selected (see [SRS §10.4](SRS.md#104-future-considerations)).
- Rate limiting policy not yet defined — add before public launch.
