from fastapi import APIRouter

from ai_images.ai_image_router import router as ai_image_router
from analytics.analytics_router import router as analytics_router
from appointments.appointment_router import router as appointment_router
from appointments.service_router import router as service_router
from authentication.router import router as auth_router
from orders.cart_router import router as cart_router
from orders.coupon_router import router as coupon_router
from orders.order_router import router as order_router
from orders.payment_router import router as payment_router
from orders.wishlist_router import router as wishlist_router
from products.category_router import router as category_router
from products.product_router import router as product_router
from reports.report_router import router as report_router
from reviews.review_router import router as review_router

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth_router)
api_router.include_router(product_router)
api_router.include_router(category_router)
api_router.include_router(cart_router)
api_router.include_router(coupon_router)
api_router.include_router(order_router)
api_router.include_router(payment_router)
api_router.include_router(wishlist_router)
api_router.include_router(service_router)
api_router.include_router(appointment_router)
api_router.include_router(review_router)
api_router.include_router(analytics_router)
api_router.include_router(report_router)
api_router.include_router(ai_image_router)


@api_router.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
