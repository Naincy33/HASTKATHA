from datetime import datetime
from typing import Optional, Literal

from pydantic import BaseModel, ConfigDict, Field, HttpUrl


class ArtisanCreate(BaseModel):
    business_name: str = Field(min_length=2, max_length=150)
    bio: Optional[str] = Field(default=None, max_length=2000)
    state: str = Field(min_length=2, max_length=100)
    district: str = Field(min_length=2, max_length=100)
    phone: str = Field(min_length=10, max_length=20)
    craft_specialization: str = Field(min_length=2, max_length=150)
    portfolio_url: Optional[HttpUrl] = None


class ArtisanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    business_name: str
    bio: Optional[str] = None
    state: Optional[str] = None
    district: Optional[str] = None
    phone: Optional[str] = None
    craft_specialization: Optional[str] = None
    portfolio_url: Optional[str] = None
    verification_status: str
    rejection_reason: Optional[str] = None
    submitted_at: Optional[datetime] = None
    reviewed_at: Optional[datetime] = None


class ArtisanApplicationAdminResponse(ArtisanResponse):
    applicant_name: str
    applicant_email: str


class ArtisanReviewRequest(BaseModel):
    decision: Literal["verified", "rejected"]
    rejection_reason: Optional[str] = Field(default=None, max_length=1000)
