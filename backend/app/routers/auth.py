import hashlib
import logging
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models.user import User
from app.schemas.auth import (
    RegisterRequest, LoginRequest, GoogleLoginRequest, UserResponse, TokenResponse,
    ForgotPasswordRequest, ResetPasswordRequest, PasswordResetRequestResponse,
)
from app.services.auth_service import hash_password, verify_password, create_access_token
from app.dependencies import get_current_user
from app.services.password_reset_email import password_reset_email_is_configured, send_password_reset_email


logger = logging.getLogger("hastkatha.auth")


router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(user_data: RegisterRequest, db: Session = Depends(get_db)):
    normalized_email = str(user_data.email).strip().lower()
    existing_user = db.query(User).filter(User.email == normalized_email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        name=user_data.name.strip(),
        email=normalized_email,
        password_hash=hash_password(user_data.password),
        role="customer",
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=TokenResponse)
def login(login_data: LoginRequest, db: Session = Depends(get_db)):
    normalized_email = str(login_data.email).strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user or not verify_password(login_data.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="User account is inactive")

    token = create_access_token({"sub": str(user.id), "role": user.role, "ver": user.token_version or 0})
    return {"access_token": token, "token_type": "bearer"}


@router.post("/google", response_model=TokenResponse)
def google_login(payload: GoogleLoginRequest, db: Session = Depends(get_db)):
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=503, detail="Google sign-in is not configured on this server")
    try:
        from google.auth.transport import requests as google_requests
        from google.oauth2 import id_token
        identity = id_token.verify_oauth2_token(payload.credential, google_requests.Request(), settings.GOOGLE_CLIENT_ID)
    except Exception:
        raise HTTPException(status_code=401, detail="Google credential is invalid or expired")

    email = str(identity.get("email", "")).strip().lower()
    if not email or not identity.get("email_verified"):
        raise HTTPException(status_code=401, detail="Google account email is not verified")

    user = db.query(User).filter(User.email == email).first()
    if user and not user.is_active:
        raise HTTPException(status_code=403, detail="User account is inactive")
    if not user:
        import secrets
        user = User(
            name=(identity.get("name") or email.split("@")[0])[:100],
            email=email,
            password_hash=hash_password(secrets.token_urlsafe(48)),
            role="customer",
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    token = create_access_token({"sub": str(user.id), "role": user.role, "ver": user.token_version or 0})
    return {"access_token": token, "token_type": "bearer"}


def _send_password_reset_email_safely(email: str, name: str, reset_url: str) -> None:
    try:
        send_password_reset_email(email, name, reset_url)
    except Exception:
        # Do not expose provider failures or reset tokens to the public API.
        logger.exception("Password recovery email delivery failed.")


@router.post("/forgot-password", response_model=PasswordResetRequestResponse)
def forgot_password(
    payload: ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Request a reset link without revealing whether an email is registered."""
    generic_message = "If an account exists for this email, password reset instructions will be sent."

    if not password_reset_email_is_configured():
        return {
            "message": generic_message,
            "email_delivery_configured": False,
        }

    normalized_email = str(payload.email).strip().lower()
    user = db.query(User).filter(
        User.email == normalized_email,
        User.is_active.is_(True),
    ).first()

    if user:
        now = datetime.now(timezone.utc)
        last_requested = user.password_reset_requested_at

        if last_requested and last_requested.tzinfo is None:
            last_requested = last_requested.replace(tzinfo=timezone.utc)

        # Avoid repeatedly emailing the same account. The same generic response
        # is returned whether a token was created or the cooldown is active.
        can_send = (
            last_requested is None
            or now - last_requested >= timedelta(seconds=60)
        )

        if can_send:
            raw_token = secrets.token_urlsafe(48)
            user.password_reset_token_hash = hashlib.sha256(
                raw_token.encode("utf-8")
            ).hexdigest()
            user.password_reset_expires_at = now + timedelta(minutes=30)
            user.password_reset_requested_at = now
            db.commit()

            reset_url = (
                f"{settings.FRONTEND_BASE_URL.rstrip('/')}"
                f"/reset-password?token={raw_token}"
            )
            background_tasks.add_task(
                _send_password_reset_email_safely,
                user.email,
                user.name,
                reset_url,
            )

    return {
        "message": generic_message,
        "email_delivery_configured": True,
    }


@router.post("/reset-password")
def reset_password(
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
):
    token_hash = hashlib.sha256(payload.token.encode("utf-8")).hexdigest()
    user = (
        db.query(User)
        .filter(User.password_reset_token_hash == token_hash)
        .with_for_update()
        .first()
    )

    now = datetime.now(timezone.utc)
    expires_at = user.password_reset_expires_at if user else None
    if expires_at and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if (
        not user
        or not user.is_active
        or not expires_at
        or expires_at <= now
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset link is invalid or has expired. Request a new one.",
        )

    user.password_hash = hash_password(payload.new_password)
    user.password_reset_token_hash = None
    user.password_reset_expires_at = None
    user.token_version = (user.token_version or 0) + 1
    db.commit()

    return {
        "message": "Your HASTKATHA password has been updated. Sign in with your new password.",
    }


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user
