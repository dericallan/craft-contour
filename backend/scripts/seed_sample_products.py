"""One-off seed: creates the 4 sample collections and 8 sample products used by the
homepage's "Shop by Collection" section. Safe to re-run -- skips anything that already
exists by slug/sku. Uses the existing service layer (products/category_service.py,
products/product_service.py), not raw SQL, so it goes through the same validation and
business logic as the real API.

Run from backend/: python -m scripts.seed_sample_products
"""

import asyncio
import uuid

from sqlalchemy import select

from database.session import SessionLocal
from models.category import Category
from models.product import Product, ProductStatus
from products import category_service, product_service
from products.category_schemas import CategoryCreate
from products.product_schemas import ImageIn, ProductCreate
from products.slugify import slugify

CATEGORIES = ["Crochet", "Scented Candles", "Artificial Flower Bouquets", "Custom Brooches & Accessories"]

PRODUCTS = [
    {
        "category": "Crochet",
        "name": "Crochet Sunflower",
        "sku": "CROCHET-001",
        "price": 549.00,
        "description": "A hand-crocheted sunflower, finished stitch by stitch in warm cotton yarn.",
        "image": "/products/crochet/crochet-sunflower.webp",
    },
    {
        "category": "Crochet",
        "name": "Crochet Flower Bouquet",
        "sku": "CROCHET-002",
        "price": 899.00,
        "description": "A small hand-crocheted bouquet that never wilts, made to order.",
        "image": "/products/crochet/crochet-flower-bouquet.webp",
    },
    {
        "category": "Scented Candles",
        "name": "Rose Scented Candle",
        "sku": "CANDLE-001",
        "price": 449.00,
        "description": "A hand-poured soy candle with a soft rose scent, finished with dried petals.",
        "image": "/products/candles/rose-scented-candle.webp",
    },
    {
        "category": "Scented Candles",
        "name": "Flower Scented Candle",
        "sku": "CANDLE-002",
        "price": 399.00,
        "description": "A hand-poured soy candle topped with pressed botanicals.",
        "image": "/products/candles/flower-candle.webp",
    },
    {
        "category": "Artificial Flower Bouquets",
        "name": "Luxury Rose Bouquet",
        "sku": "BOUQUET-001",
        "price": 1299.00,
        "description": "An arrangement of premium artificial roses, arranged by hand for lasting display.",
        "image": "/products/bouquets/luxury-rose-bouquet.webp",
    },
    {
        "category": "Artificial Flower Bouquets",
        "name": "Pastel Flower Bouquet",
        "sku": "BOUQUET-002",
        "price": 799.00,
        "description": "A soft pastel arrangement of artificial blooms, arranged by hand.",
        "image": "/products/bouquets/pastel-bouquet.webp",
    },
    {
        "category": "Custom Brooches & Accessories",
        "name": "Custom Brooch",
        "sku": "BROOCH-001",
        "price": 349.00,
        "description": "A handmade brooch, shaped and finished one at a time.",
        "image": "/products/accessories/custom-brooch.webp",
    },
    {
        "category": "Custom Brooches & Accessories",
        "name": "Floral Brooch",
        "sku": "BROOCH-002",
        "price": 299.00,
        "description": "A handmade floral brooch, finished with fine detail work.",
        "image": "/products/accessories/floral-brooch.webp",
    },
]


async def main() -> None:
    async with SessionLocal() as db:
        category_ids: dict[str, uuid.UUID] = {}

        for name in CATEGORIES:
            slug = slugify(name)
            existing = await db.scalar(select(Category).where(Category.slug == slug))
            if existing is not None:
                category_ids[name] = existing.id
                print(f"category exists, skipping: {name}")
                continue
            category = await category_service.create_category(db, CategoryCreate(name=name))
            category_ids[name] = category.id
            print(f"created category: {name}")

        for item in PRODUCTS:
            existing = await db.scalar(select(Product).where(Product.sku == item["sku"]))
            if existing is not None:
                print(f"product exists, skipping: {item['name']} ({item['sku']})")
                continue
            await product_service.create_product(
                db,
                ProductCreate(
                    category_id=category_ids[item["category"]],
                    name=item["name"],
                    description=item["description"],
                    price=item["price"],
                    sku=item["sku"],
                    stock_quantity=15,
                    status=ProductStatus.ACTIVE,
                    images=[ImageIn(url=item["image"], sort_order=0)],
                ),
            )
            print(f"created product: {item['name']} ({item['sku']})")


if __name__ == "__main__":
    asyncio.run(main())
