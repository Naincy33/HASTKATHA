from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import Base, engine
from app.config import settings
from app.services.seed_crafts import seed_crafts

# Import models so SQLAlchemy knows about all tables, including checkout records.
from app.models import User, Artisan, Craft, Product, ProductImage, Order, OrderItem

from app.routers import auth
from app.routers import artisan
from app.routers import craft
from app.routers import product
from app.routers import product_image
from app.routers import order
from app.routers import review
from app.routers import ml
from app.routers import rag
from app.routers import upload

from app.routers import ai_listing

from fastapi.staticfiles import StaticFiles
from pathlib import Path
# Create database tables

Base.metadata.create_all(bind=engine)
seed_crafts()

UPLOADS_DIR = Path(__file__).resolve().parent.parent / "uploads"
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)


app = FastAPI(
    title="HASTKATHA API",
    description="AI-powered digital ecosystem for Indian traditional crafts",
    version="1.0.0"
)

app.mount(
    "/uploads",
    StaticFiles(directory=str(UPLOADS_DIR)),
    name="uploads",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in settings.FRONTEND_ORIGINS.split(",")
        if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Routers
app.include_router(auth.router)
app.include_router(artisan.router)
app.include_router(craft.router)
app.include_router(product.router)
app.include_router(product_image.router)
app.include_router(order.router)
app.include_router(review.router)
app.include_router(ml.router)
app.include_router(rag.router)
app.include_router(upload.router)
app.include_router(ai_listing.router)

@app.get("/")
def root():
    return {
        "message": "Welcome to HASTKATHA API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "HASTKATHA API"
    }