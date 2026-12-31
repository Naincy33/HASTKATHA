from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models.user import User
from app.models.artisan import Artisan


security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired authentication token",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(
            credentials.credentials,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
        user_id = int(payload.get("sub"))
        token_version = int(payload.get("ver", 0))
    except (JWTError, TypeError, ValueError):
        raise credentials_exception

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise credentials_exception
    if token_version != (user.token_version or 0):
        raise credentials_exception
    if not user.is_active:
        raise HTTPException(status_code=403, detail="User account is inactive")
    return user


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


def require_artisan(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> User:
    if current_user.role != "artisan":
        raise HTTPException(status_code=403, detail="Verified seller access required")
    profile = db.query(Artisan).filter(Artisan.user_id == current_user.id).first()
    if not profile or profile.verification_status != "verified":
        raise HTTPException(status_code=403, detail="Your artisan application must be approved before you can sell.")
    return current_user


def require_customer(current_user: User = Depends(get_current_user)) -> User:
    # The platform owner/admin may also test the buyer checkout journey.
    if current_user.role not in {"customer", "admin", "artisan"}:
        raise HTTPException(status_code=403, detail="Buyer access required")
    return current_user
