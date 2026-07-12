const CART_SESSION_KEY = "cc_cart_session_id";

export function peekCartSessionId(): string | null {
  return localStorage.getItem(CART_SESSION_KEY);
}

export function getCartSessionId(): string {
  let sessionId = localStorage.getItem(CART_SESSION_KEY);
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    localStorage.setItem(CART_SESSION_KEY, sessionId);
  }
  return sessionId;
}

export function clearCartSessionId(): void {
  localStorage.removeItem(CART_SESSION_KEY);
}
