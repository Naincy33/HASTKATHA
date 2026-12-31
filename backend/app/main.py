import logging
from contextlib import asynccontextmanager
from pathlib import Path
from threading import Thread

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import inspect, text

from app.config import settings
from app.database import Base, engine
from app.services.seed_crafts import seed_crafts
from app.services.seed_demo_marketplace import seed_demo_marketplace

# Import models so SQLAlchemy knows about all tables, including checkout records.
from app.models import User, Artisan, Craft, Product, ProductImage, Order, OrderItem, UploadedAsset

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


logger = logging.getLogger("hastkatha.startup")


def ensure_marketplace_columns() -> None:
    """Apply additive columns for existing databases; safe to run repeatedly."""
    required_columns = {
        "users": {
            "password_reset_token_hash": "VARCHAR(64)",
            "password_reset_expires_at": "TIMESTAMP WITH TIME ZONE",
            "password_reset_requested_at": "TIMESTAMP WITH TIME ZONE",
            "token_version": "INTEGER NOT NULL DEFAULT 0",
        },
        "products": {
            "compare_at_price": "DOUBLE PRECISION",
            "is_demo": "BOOLEAN NOT NULL DEFAULT FALSE",
            "source_name": "VARCHAR(100)",
            "source_url": "VARCHAR(1000)",
        },
        "product_images": {
            "source_page_url": "VARCHAR(1000)",
            "photographer": "VARCHAR(150)",
            "license_name": "VARCHAR(100)",
            "license_url": "VARCHAR(500)",
        },
        "orders": {
            "is_demo": "BOOLEAN NOT NULL DEFAULT FALSE",
        },
        "artisans": {
            "phone": "VARCHAR(20)",
            "craft_specialization": "VARCHAR(150)",
            "portfolio_url": "VARCHAR(1000)",
            "rejection_reason": "TEXT",
            "submitted_at": "TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()",
            "reviewed_at": "TIMESTAMP WITH TIME ZONE",
            "reviewed_by": "INTEGER REFERENCES users(id)",
        },
        "order_items": {
            "seller_status": "VARCHAR(40) NOT NULL DEFAULT 'awaiting_acceptance'",
            "seller_updated_at": "TIMESTAMP WITH TIME ZONE",
        },
    }

    inspector = inspect(engine)
    existing_tables = set(inspector.get_table_names())
    with engine.begin() as connection:
        for table_name, columns in required_columns.items():
            if table_name not in existing_tables:
                continue
            existing_columns = {
                column["name"] for column in inspect(engine).get_columns(table_name)
            }
            for column_name, column_type in columns.items():
                if column_name not in existing_columns:
                    connection.execute(
                        text(
                            f"ALTER TABLE {table_name} "
                            f"ADD COLUMN {column_name} {column_type}"
                        )
                    )


def initialize_database_and_catalogue(app: FastAPI) -> None:
    """Prepare tables and seed sample catalogues without blocking health checks."""
    try:
        logger.info("Database initialization started.")
        Base.metadata.create_all(bind=engine)
        ensure_marketplace_columns()
        seed_crafts()
        seed_demo_marketplace()
        app.state.catalog_ready = True
        app.state.catalog_error = None
        logger.info("Database initialization and marketplace catalogue seeding completed.")
    except Exception as exc:
        app.state.catalog_error = str(exc)
        logger.exception("Database/catalogue initialization failed.")


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.catalog_ready = False
    app.state.catalog_error = None
    initializer = Thread(
        target=initialize_database_and_catalogue,
        args=(app,),
        name="hastkatha-db-init",
        daemon=True,
    )
    initializer.start()
    yield


UPLOADS_DIR = Path(__file__).resolve().parent.parent / "uploads"
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)


app = FastAPI(
    title="HASTKATHA API",
    description="AI-powered digital ecosystem for Indian traditional crafts",
    version="1.0.0",
    lifespan=lifespan,
)

app.mount(
    "/uploads",
    StaticFiles(directory=str(UPLOADS_DIR)),
    name="uploads",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip().rstrip("/")
        for origin in settings.FRONTEND_ORIGINS.split(",")
        if origin.strip()
    ],
    # Vercel generates immutable deployment and branch aliases. Restrict the
    # regex to this project and its Vercel team hostnames.
    allow_origin_regex=r"^https://hastkatha(?:-[a-z0-9-]+)?(?:-naincy33s-projects)?\.vercel\.app$",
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
        "status": "running",
    }


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "HASTKATHA API",
        "catalog_ready": bool(getattr(app.state, "catalog_ready", False)),
        "catalog_error": getattr(app.state, "catalog_error", None),
    }
