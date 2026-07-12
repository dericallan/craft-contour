from config import settings
from models.order import Order
from notifications.email_client import send_email


def send_order_confirmation_email(order: Order, customer_email: str) -> None:
    item_count = sum(item.quantity for item in order.items)
    subject = f"Order confirmed -- #{str(order.id)[:8]}"
    body = (
        f"Thanks for your order! We've received order #{str(order.id)[:8]} "
        f"({item_count} item{'s' if item_count != 1 else ''}, total ₹{order.total:.2f}).\n\n"
        f"View your order: {settings.frontend_url}/orders/{order.id}"
    )
    send_email(customer_email, subject, body)


def send_shipping_update_email(order: Order, customer_email: str) -> None:
    subject = f"Your order has shipped -- #{str(order.id)[:8]}"
    tracking_line = f"Tracking number: {order.tracking_number}\n\n" if order.tracking_number else ""
    body = (
        f"Good news -- order #{str(order.id)[:8]} has shipped.\n\n"
        f"{tracking_line}"
        f"View your order: {settings.frontend_url}/orders/{order.id}"
    )
    send_email(customer_email, subject, body)
