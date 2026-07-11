from fastapi import APIRouter

from authentication.router import router as auth_router

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth_router)


@api_router.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
