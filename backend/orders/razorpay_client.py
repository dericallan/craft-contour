import hashlib
import hmac

import httpx

from config import settings

_BASE_URL = "https://api.razorpay.com/v1"


def _to_paise(amount: float) -> int:
    return round(amount * 100)


async def create_order(amount: float, receipt: str) -> dict:
    """Creates a Razorpay order (payment intent). Amount is in rupees; Razorpay wants paise."""
    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{_BASE_URL}/orders",
            auth=(settings.razorpay_key_id, settings.razorpay_key_secret),
            json={"amount": _to_paise(amount), "currency": "INR", "receipt": receipt},
        )
        response.raise_for_status()
        return response.json()


def verify_webhook_signature(body: bytes, signature: str) -> bool:
    expected = hmac.new(settings.razorpay_webhook_secret.encode(), body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)


async def refund_payment(gateway_payment_id: str, amount: float) -> dict:
    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{_BASE_URL}/payments/{gateway_payment_id}/refund",
            auth=(settings.razorpay_key_id, settings.razorpay_key_secret),
            json={"amount": _to_paise(amount)},
        )
        response.raise_for_status()
        return response.json()
