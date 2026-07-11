from fastapi import APIRouter

from authentication.router import router as auth_router
from products.category_router import router as category_router
from products.product_router import router as product_router

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth_router)
api_router.include_router(product_router)
api_router.include_router(category_router)


@api_router.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
