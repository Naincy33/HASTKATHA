import logging
from email.message import EmailMessage
from smtplib import SMTP, SMTP_SSL
from html import escape

import requests

from app.config import settings


logger = logging.getLogger("hastkatha.password_reset")


def password_reset_email_is_configured() -> bool:
    resend_ready = bool(settings.RESEND_API_KEY and settings.RESEND_FROM_EMAIL)
    smtp_ready = bool(settings.SMTP_HOST and settings.SMTP_FROM_EMAIL)
    return resend_ready or smtp_ready


def send_password_reset_email(email: str, name: str, reset_url: str) -> None:
    """Send a one-time reset link through Resend or configured SMTP."""
    safe_name = escape(name or "there")
    safe_url = escape(reset_url, quote=True)
    subject = "Reset your HASTKATHA password"

    text_body = (
        f"Hello {name or 'there'},\n\n"
        "We received a request to reset your HASTKATHA password.\n"
        f"Use this link within 30 minutes: {reset_url}\n\n"
        "If you did not request this, you can safely ignore this email.\n"
        "Your password will not change unless the link is used.\n\n"
        "HASTKATHA"
    )
    html_body = f"""
    <div style="margin:0;padding:36px 16px;background:#f6f1e7;font-family:Arial,sans-serif;color:#202720">
      <div style="max-width:560px;margin:0 auto;padding:36px;background:#fffdf8;border:1px solid #e6ded0;border-radius:22px">
        <p style="margin:0 0 16px;color:#a9523c;font-size:11px;font-weight:bold;letter-spacing:2px">HASTKATHA ACCOUNT SECURITY</p>
        <h1 style="margin:0 0 16px;font-family:Georgia,serif;font-size:32px">Reset your password.</h1>
        <p style="font-size:15px;line-height:1.7">Hello {safe_name}, we received a request to reset your HASTKATHA password.</p>
        <p style="margin:26px 0">
          <a href="{safe_url}" style="display:inline-block;padding:14px 22px;background:#202720;color:#fffaf1;text-decoration:none;border-radius:999px;font-weight:bold">Create a new password</a>
        </p>
        <p style="color:#737b70;font-size:13px;line-height:1.7">This link expires in 30 minutes and can only be used once. If you did not request a reset, ignore this email. Your password will not change.</p>
        <p style="margin:28px 0 0;color:#92978e;font-size:11px">DISCOVER · EMPOWER · PRESERVE</p>
      </div>
    </div>
    """

    if settings.RESEND_API_KEY and settings.RESEND_FROM_EMAIL:
        response = requests.post(
            "https://api.resend.com/emails",
            headers={
                "Authorization": f"Bearer {settings.RESEND_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "from": settings.RESEND_FROM_EMAIL,
                "to": [email],
                "subject": subject,
                "text": text_body,
                "html": html_body,
            },
            timeout=20,
        )
        response.raise_for_status()
        logger.info("Password recovery email submitted through Resend.")
        return

    if settings.SMTP_HOST and settings.SMTP_FROM_EMAIL:
        message = EmailMessage()
        message["Subject"] = subject
        message["From"] = settings.SMTP_FROM_EMAIL
        message["To"] = email
        message.set_content(text_body)
        message.add_alternative(html_body, subtype="html")

        if settings.SMTP_PORT == 465:
            with SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=20) as server:
                if settings.SMTP_USERNAME:
                    server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD or "")
                server.send_message(message)
        else:
            with SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=20) as server:
                if settings.SMTP_USE_TLS:
                    server.starttls()
                if settings.SMTP_USERNAME:
                    server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD or "")
                server.send_message(message)

        logger.info("Password recovery email submitted through SMTP.")
        return

    logger.error("Password recovery email was not sent: no mail provider is configured.")
