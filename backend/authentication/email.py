import logging
import smtplib
from email.message import EmailMessage

from config import settings

logger = logging.getLogger(__name__)


def send_password_reset_email(to_email: str, reset_link: str) -> None:
    """Sends via SMTP if configured; otherwise logs the link (dev default, no email provider chosen yet)."""
    if not settings.smtp_host:
        logger.info("SMTP not configured; password reset link for %s: %s", to_email, reset_link)
        return

    message = EmailMessage()
    message["Subject"] = "Reset your Craft & Contour password"
    message["From"] = settings.smtp_from
    message["To"] = to_email
    message.set_content(f"Use this link to reset your password: {reset_link}")

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port) as server:
        server.starttls()
        if settings.smtp_user and settings.smtp_password:
            server.login(settings.smtp_user, settings.smtp_password)
        server.send_message(message)
