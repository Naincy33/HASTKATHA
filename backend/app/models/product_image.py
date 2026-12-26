from sqlalchemy import Column, Integer, String, ForeignKey, Boolean

from app.database import Base


class ProductImage(Base):
    __tablename__ = "product_images"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    image_url = Column(String(1000), nullable=False)
    is_primary = Column(Boolean, default=False)
    source_page_url = Column(String(1000), nullable=True)
    photographer = Column(String(150), nullable=True)
    license_name = Column(String(100), nullable=True)
    license_url = Column(String(500), nullable=True)
