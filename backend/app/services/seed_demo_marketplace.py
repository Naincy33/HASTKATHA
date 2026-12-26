import secrets

from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.artisan import Artisan
from app.models.craft import Craft
from app.models.product import Product
from app.models.product_image import ProductImage
from app.models.user import User
from app.services.auth_service import hash_password


LICENSE_BY_SA = "CC BY-SA 4.0"
LICENSE_BY_SA_URL = "https://creativecommons.org/licenses/by-sa/4.0/"
LICENSE_BY_2 = "CC BY 2.0"
LICENSE_BY_2_URL = "https://creativecommons.org/licenses/by/2.0/"

IMAGE_CREDITS = {
    "bamboo": {
        "image_url": "https://commons.wikimedia.org/wiki/Special:FilePath/Bamboo%20basketry%20products.jpg?width=1200",
        "source_page_url": "https://commons.wikimedia.org/wiki/File:Bamboo_basketry_products.jpg",
        "photographer": "Tanusree1234",
        "license_name": LICENSE_BY_SA,
        "license_url": LICENSE_BY_SA_URL,
    },
    "jute": {
        "image_url": "https://commons.wikimedia.org/wiki/Special:FilePath/Handicraft%20sector%20in%20india-Smitam.jpg?width=1200",
        "source_page_url": "https://commons.wikimedia.org/wiki/File:Handicraft_sector_in_india-Smitam.jpg",
        "photographer": "Smitam Lifestyle",
        "license_name": LICENSE_BY_SA,
        "license_url": LICENSE_BY_SA_URL,
    },
    "pottery": {
        "image_url": "https://commons.wikimedia.org/wiki/Special:FilePath/India%20pottery.jpg?width=1200",
        "source_page_url": "https://commons.wikimedia.org/wiki/File:India_pottery.jpg",
        "photographer": "Susieeeque",
        "license_name": LICENSE_BY_SA,
        "license_url": LICENSE_BY_SA_URL,
    },
    "wood": {
        "image_url": "https://commons.wikimedia.org/wiki/Special:FilePath/Wooden%20handicraft.jpg?width=1200",
        "source_page_url": "https://commons.wikimedia.org/wiki/File:Wooden_handicraft.jpg",
        "photographer": "PrachiJha16",
        "license_name": LICENSE_BY_SA,
        "license_url": LICENSE_BY_SA_URL,
    },
    "embroidery": {
        "image_url": "https://commons.wikimedia.org/wiki/Special:FilePath/Embroidery%20Handicraft.jpg?width=1200",
        "source_page_url": "https://commons.wikimedia.org/wiki/File:Embroidery_Handicraft.jpg",
        "photographer": "TAPAS KUMAR HALDER",
        "license_name": LICENSE_BY_SA,
        "license_url": LICENSE_BY_SA_URL,
    },
    "block_print": {
        "image_url": "https://commons.wikimedia.org/wiki/Special:FilePath/Woman%20doing%20Block%20Printing%20at%20Halasur%20village%2C%20Karnataka.jpg?width=1200",
        "source_page_url": "https://commons.wikimedia.org/wiki/File:Woman_doing_Block_Printing_at_Halasur_village,_Karnataka.jpg",
        "photographer": "Anne Roberts",
        "license_name": LICENSE_BY_2,
        "license_url": LICENSE_BY_2_URL,
    },
    "copper": {
        "image_url": "https://commons.wikimedia.org/wiki/Special:FilePath/Indian%20thali.jpg?width=1200",
        "source_page_url": "https://commons.wikimedia.org/wiki/File:Indian_thali.jpg",
        "photographer": "Kamalica",
        "license_name": LICENSE_BY_SA,
        "license_url": LICENSE_BY_SA_URL,
    },
    "metal": {
        "image_url": "https://commons.wikimedia.org/wiki/Special:FilePath/Metalcrafts.jpg?width=1200",
        "source_page_url": "https://commons.wikimedia.org/wiki/File:Metalcrafts.jpg",
        "photographer": "Vinodarch",
        "license_name": LICENSE_BY_SA,
        "license_url": LICENSE_BY_SA_URL,
    },
}

# Values are research snapshots from the repository's IndiaHandmade dataset.
# Prices and stock below are DEMO values, never live seller availability.
DEMO_PRODUCTS = [
    {
        "name": "Handmade Bamboo & Cane Stool",
        "price": 1199,
        "compare_at_price": None,
        "craft_id": 1,
        "material": "Bamboo and cane",
        "description": "A simple, versatile bamboo-and-cane stool. This sample listing uses a research price snapshot; confirm current price and availability with the original seller.",
        "source_url": "https://www.indiahandmade.com/buy-handmade-bamboo-cane-stool-online.html",
        "image": "bamboo",
    },
    {
        "name": "Handmade Cane Lawn Table with Glass Top",
        "price": 3250,
        "compare_at_price": 3299,
        "craft_id": 121,
        "material": "Cane and glass",
        "description": "A cane table with a glass top, included as an indicative marketplace sample from the product research dataset.",
        "source_url": "https://www.indiahandmade.com/lawn-table.html",
        "image": "bamboo",
    },
    {
        "name": "Handmade Bamboo & Cane Lounge Chair",
        "price": 3550,
        "compare_at_price": 3600,
        "craft_id": 121,
        "material": "Bamboo and cane",
        "description": "A lightweight lounge-chair reference listing. The photo is representative bamboo craft imagery, not a verified photo of this exact SKU.",
        "source_url": "https://www.indiahandmade.com/buy-handmade-bamboo-cane-lounge-chair-36-14-16-inch-online.html",
        "image": "bamboo",
    },
    {
        "name": "Jute Applique Handwork Bag",
        "price": 349,
        "compare_at_price": 499,
        "craft_id": 44,
        "material": "Jute",
        "description": "A jute applique bag from the product research snapshot. Confirm the live seller listing before relying on its displayed reference price.",
        "source_url": "https://www.indiahandmade.com/catalog/product/view/id/16858/s/stylish-eco-friendly-jute-applique-handwork-bag-for-women/category/473/",
        "image": "jute",
    },
    {
        "name": "Eco Friendly Jute Handicraft Bag",
        "price": 499,
        "compare_at_price": 699,
        "craft_id": 252,
        "material": "Jute",
        "description": "A reusable jute handicraft-bag reference listing with an indicative research price.",
        "source_url": "https://www.indiahandmade.com/catalog/product/view/id/16861/s/shop-eco-friendly-jute-handicraft-bag-online-india/category/473/",
        "image": "jute",
    },
    {
        "name": "Hand Embroidery Punjabi Jutti with Moti Work",
        "price": 675,
        "compare_at_price": 750,
        "craft_id": 38,
        "material": "Embroidered textile and footwear",
        "description": "An embroidered jutti reference listing. The accompanying photograph shows Indian embroidery as craft context, not this exact pair.",
        "source_url": "https://www.indiahandmade.com/catalog/product/view/id/7046/s/buy-handmade-punjabi-jutti-with-pearls-work-online/category/473/",
        "image": "embroidery",
    },
    {
        "name": "Handcrafted Block Printed Cotton Bottle Bag",
        "price": 220,
        "compare_at_price": None,
        "craft_id": 63,
        "material": "Cotton",
        "description": "A reusable cotton bottle-bag reference listing. The photograph represents a hand-block-printing process and its makers.",
        "source_url": "https://www.indiahandmade.com/catalog/product/view/id/16600/s/del49234798/category/473/",
        "image": "block_print",
    },
    {
        "name": "Terracotta Water Bottle with Floral Painting",
        "price": 420,
        "compare_at_price": None,
        "craft_id": 196,
        "material": "Terracotta",
        "description": "A painted terracotta bottle reference listing. The image is a representative Delhi terracotta pottery market photograph.",
        "source_url": "https://www.indiahandmade.com/water-bottle-1.html",
        "image": "pottery",
    },
    {
        "name": "Handcrafted Terracotta Pots with Madhubani Art",
        "price": 1999,
        "compare_at_price": None,
        "craft_id": 40,
        "material": "Terracotta",
        "description": "A decorated terracotta-pot reference listing from the research dataset; the image is representative pottery imagery.",
        "source_url": "https://www.indiahandmade.com/catalog/product/view/id/3158/s/buy-handcrafted-terracotta-pots-decorated-with-madhubani-art-online/category/473/",
        "image": "pottery",
    },
    {
        "name": "Handcrafted Wooden Serving Trolley",
        "price": 12500,
        "compare_at_price": 19500,
        "craft_id": 213,
        "material": "Wood",
        "description": "A wooden serving-trolley reference listing. The photograph shows Indian wooden handicraft from Kolkata and is representative rather than an exact product shot.",
        "source_url": "https://www.indiahandmade.com/catalog/product/view/id/17190/s/buy-handcrafted-wooden-serving-trolley-online/category/473/",
        "image": "wood",
    },
    {
        "name": "Handmade Wooden Musical Flute",
        "price": 300,
        "compare_at_price": 499,
        "craft_id": 209,
        "material": "Wood",
        "description": "A wooden flute reference listing from the product research snapshot; confirm current price and availability with the original seller.",
        "source_url": "https://www.indiahandmade.com/catalog/product/view/id/17409/s/buy-handmade-wooden-musical-flute-online/category/473/",
        "image": "wood",
    },
    {
        "name": "Handcrafted Copper Dinner Thali Set for 2",
        "price": 5000,
        "compare_at_price": 10000,
        "craft_id": 225,
        "material": "Copper",
        "description": "A copper dinner-set reference listing. The image illustrates traditional Indian copper serving utensils and is not a photograph of this exact set.",
        "source_url": "https://www.indiahandmade.com/catalog/product/view/id/15550/s/order-handcrafted-copper-hammered-dinner-thali-set-for-2/category/473/",
        "image": "copper",
    },
    {
        "name": "Silk Thread Bangles",
        "price": 130,
        "compare_at_price": 150,
        "craft_id": 161,
        "material": "Silk thread",
        "description": "A silk-thread bangle reference listing with an indicative price drawn from the research dataset.",
        "source_url": "https://www.indiahandmade.com/catalog/product/view/id/18899/s/shop-handmade-silk-thread-bangles-in-brown-online/category/473/",
        "image": "embroidery",
    },
    {
        "name": "Embroidery and Mirror Work Cushion Cover",
        "price": 500,
        "compare_at_price": None,
        "craft_id": 38,
        "material": "Textile and embroidery",
        "description": "An embroidered cushion-cover reference listing. The photo is representative embroidery-process imagery, not the exact cushion cover.",
        "source_url": "https://www.indiahandmade.com/catalog/product/view/id/16341/s/buy-handcrafted-mirror-work-cushion-cover-online/category/473/",
        "image": "embroidery",
    },
    {
        "name": "Cane & Bamboo Tray Table",
        "price": 2500,
        "compare_at_price": 2550,
        "craft_id": 121,
        "material": "Cane and bamboo",
        "description": "A cane-and-bamboo table reference listing from the market research dataset.",
        "source_url": "https://www.indiahandmade.com/cane-and-bamboo-tray-table.html",
        "image": "bamboo",
    },
    {
        "name": "Handcrafted Wooden Coaster Set",
        "price": 450,
        "compare_at_price": 550,
        "craft_id": 213,
        "material": "Wood",
        "description": "A wooden coaster-set reference listing. The photograph is a representative Indian wooden-handicraft image.",
        "source_url": "https://www.indiahandmade.com/catalog/product/view/id/17210/s/buy-handcrafted-wooden-kettle-shaped-coaster-set-online/category/473/",
        "image": "wood",
    },
    {
        "name": "Handcrafted Metal Flower Planter",
        "price": 490,
        "compare_at_price": 980,
        "craft_id": 176,
        "material": "Metal",
        "description": "A metal planter reference listing. The associated photograph shows Indian metalcraft and is representative category imagery.",
        "source_url": "https://www.indiahandmade.com/catalog/product/view/id/16308/s/handcrafted-metal-flower-planter-for-sale-50x50x50-cm/category/473/",
        "image": "metal",
    },
    {
        "name": "Handcrafted Leather Camel Figurine",
        "price": 700,
        "compare_at_price": 800,
        "craft_id": 75,
        "material": "Leather",
        "description": "A leather craft reference listing from the research dataset. No exact-product image is supplied in this sample catalogue.",
        "source_url": "https://www.indiahandmade.com/handcrafted-leather-camel-figurine-set-of-2.html",
        "image": None,
    },
]


def seed_demo_marketplace() -> int:
    """Create a repeatable, clearly labelled demo catalogue for marketplace UI testing."""
    db: Session = SessionLocal()
    inserted = 0
    try:
        seller = db.query(User).filter(User.email == "catalog-demo@hastkatha.invalid").first()
        if not seller:
            seller = User(
                name="HASTKATHA Sample Catalogue",
                email="catalog-demo@hastkatha.invalid",
                password_hash=hash_password(secrets.token_urlsafe(48)),
                role="artisan",
                is_active=False,
            )
            db.add(seller)
            db.flush()

        artisan = db.query(Artisan).filter(Artisan.user_id == seller.id).first()
        if not artisan:
            artisan = Artisan(
                user_id=seller.id,
                business_name="HASTKATHA Sample Catalogue",
                bio="Non-login demo seller used only to preview marketplace cards and checkout.",
                state="India",
                district="Sample catalogue",
                verification_status="demo",
            )
            db.add(artisan)
            db.flush()

        # Fetch all craft and previously seeded product rows in two queries,
        # rather than issuing one query per sample item during app startup.
        craft_ids = {item["craft_id"] for item in DEMO_PRODUCTS}
        source_urls = {item["source_url"] for item in DEMO_PRODUCTS}
        crafts = {
            craft.id: craft
            for craft in db.query(Craft).filter(Craft.id.in_(craft_ids)).all()
        }
        existing_source_urls = {
            product.source_url
            for product in (
                db.query(Product)
                .filter(
                    Product.is_demo.is_(True),
                    Product.source_url.in_(source_urls),
                )
                .all()
            )
        }

        pending: list[tuple[Product, dict]] = []
        for item in DEMO_PRODUCTS:
            craft = crafts.get(item["craft_id"])
            if not craft:
                print(f"[SEED] Skipping demo product; craft id {item['craft_id']} not found.")
                continue
            if item["source_url"] in existing_source_urls:
                continue

            product = Product(
                artisan_id=artisan.id,
                craft_id=craft.id,
                name=item["name"],
                description=item["description"],
                price=float(item["price"]),
                compare_at_price=(
                    float(item["compare_at_price"])
                    if item["compare_at_price"] is not None
                    else None
                ),
                stock=25,
                material=item["material"],
                dimensions=None,
                production_time_days=None,
                is_active=True,
                is_demo=True,
                source_name="IndiaHandmade research snapshot",
                source_url=item["source_url"],
            )
            db.add(product)
            pending.append((product, item))

        # A single flush creates all product IDs; then a single commit persists
        # products and their images together.
        if pending:
            db.flush()
            for product, item in pending:
                image_key = item["image"]
                if image_key:
                    image = IMAGE_CREDITS[image_key]
                    db.add(
                        ProductImage(
                            product_id=product.id,
                            image_url=image["image_url"],
                            is_primary=True,
                            source_page_url=image["source_page_url"],
                            photographer=image["photographer"],
                            license_name=image["license_name"],
                            license_url=image["license_url"],
                        )
                    )
            db.commit()
            inserted = len(pending)

        print(f"[SEED] Demo marketplace ready; inserted {inserted} sample product(s).")
        return inserted
    except Exception as exc:
        db.rollback()
        print(f"[SEED] Demo marketplace seeding failed: {exc}")
        raise
    finally:
        db.close()
