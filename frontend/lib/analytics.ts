import { apiFetch } from "./api-client";

export type AnalyticsEventType = "product_view" | "add_to_cart" | "checkout_start" | "purchase";

export function trackEvent(eventType: AnalyticsEventType, payload?: Record<string, unknown>): void {
  void apiFetch("/analytics/events", {
    method: "POST",
    body: JSON.stringify({ event_type: eventType, payload: payload ?? null }),
  }).catch(() => undefined);
}
