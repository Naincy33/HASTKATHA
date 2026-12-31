from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, require_admin
from app.models.artisan import Artisan
from app.models.user import User
from app.schemas.artisan import (
    ArtisanCreate,
    ArtisanResponse,
    ArtisanApplicationAdminResponse,
    ArtisanReviewRequest,
)


router = APIRouter(prefix="/artisans", tags=["Artisans"])


def _application_payload(profile: Artisan, user: User) -> dict:
    return {
        "id": profile.id,
        "user_id": profile.user_id,
        "business_name": profile.business_name,
        "bio": profile.bio,
        "state": profile.state,
        "district": profile.district,
        "phone": profile.phone,
        "craft_specialization": profile.craft_specialization,
        "portfolio_url": profile.portfolio_url,
        "verification_status": profile.verification_status,
        "rejection_reason": profile.rejection_reason,
        "submitted_at": profile.submitted_at,
        "reviewed_at": profile.reviewed_at,
        "applicant_name": user.name,
        "applicant_email": user.email,
    }


@router.post("/apply", response_model=ArtisanResponse, status_code=status.HTTP_201_CREATED)
def apply_to_sell(
    application: ArtisanCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "customer":
        raise HTTPException(status_code=403, detail="Only customer accounts can submit a seller application.")

    profile = db.query(Artisan).filter(Artisan.user_id == current_user.id).first()
    if profile and profile.verification_status == "verified":
        raise HTTPException(status_code=409, detail="Your artisan account is already verified.")
    if profile and profile.verification_status == "pending":
        raise HTTPException(status_code=409, detail="Your application is already waiting for admin review.")

    if profile:
        profile.business_name = application.business_name.strip()
        profile.bio = application.bio.strip() if application.bio else None
        profile.state = application.state.strip()
        profile.district = application.district.strip()
        profile.phone = application.phone.strip()
        profile.craft_specialization = application.craft_specialization.strip()
        profile.portfolio_url = str(application.portfolio_url) if application.portfolio_url else None
        profile.verification_status = "pending"
        profile.rejection_reason = None
        profile.submitted_at = datetime.now(timezone.utc)
        profile.reviewed_at = None
        profile.reviewed_by = None
    else:
        profile = Artisan(
            user_id=current_user.id,
            business_name=application.business_name.strip(),
            bio=application.bio.strip() if application.bio else None,
            state=application.state.strip(),
            district=application.district.strip(),
            phone=application.phone.strip(),
            craft_specialization=application.craft_specialization.strip(),
            portfolio_url=str(application.portfolio_url) if application.portfolio_url else None,
            verification_status="pending",
        )
        db.add(profile)

    db.commit()
    db.refresh(profile)
    return profile


# Backwards-compatible alias for earlier clients.
@router.post("/", response_model=ArtisanResponse, status_code=status.HTTP_201_CREATED)
def create_artisan(
    application: ArtisanCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return apply_to_sell(application, db, current_user)


@router.get("/me", response_model=ArtisanResponse)
def get_my_artisan_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    profile = db.query(Artisan).filter(Artisan.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Artisan application not found")
    return profile


@router.get("/admin/applications", response_model=list[ArtisanApplicationAdminResponse])
def list_artisan_applications(
    application_status: str = "pending",
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    allowed = {"pending", "verified", "rejected", "all"}
    if application_status not in allowed:
        raise HTTPException(status_code=400, detail=f"application_status must be one of {sorted(allowed)}")

    query = db.query(Artisan, User).join(User, User.id == Artisan.user_id)
    if application_status != "all":
        query = query.filter(Artisan.verification_status == application_status)
    rows = query.order_by(Artisan.submitted_at.desc()).all()
    return [_application_payload(profile, applicant) for profile, applicant in rows]


@router.patch("/{artisan_id}/review", response_model=ArtisanApplicationAdminResponse)
def review_artisan_application(
    artisan_id: int,
    decision: ArtisanReviewRequest,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    profile = db.query(Artisan).filter(Artisan.id == artisan_id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Artisan application not found")
    if profile.verification_status != "pending":
        raise HTTPException(status_code=409, detail="Only pending applications can be reviewed.")

    applicant = db.query(User).filter(User.id == profile.user_id).first()
    if not applicant:
        raise HTTPException(status_code=404, detail="Applicant account not found")

    if decision.decision == "verified":
        profile.verification_status = "verified"
        profile.rejection_reason = None
        applicant.role = "artisan"
        applicant.is_active = True
    else:
        profile.verification_status = "rejected"
        profile.rejection_reason = decision.rejection_reason or "Please update your application and apply again."
        if applicant.role == "artisan":
            applicant.role = "customer"

    profile.reviewed_at = datetime.now(timezone.utc)
    profile.reviewed_by = admin.id
    db.commit()
    db.refresh(profile)
    db.refresh(applicant)
    return _application_payload(profile, applicant)
