import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from authentication.dependencies import get_current_user
from database.session import get_db
from models.user import User
from orders import wishlist_service
from orders.wishlist_schemas import WishlistItemAdd, WishlistOut

router = APIRouter(prefix="/wishlist", tags=["wishlist"])


@router.get("", response_model=WishlistOut)
async def get_wishlist(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> WishlistOut:
    wishlist = await wishlist_service.get_or_create_wishlist(db, current_user.id)
    return await wishlist_service.to_wishlist_out(db, wishlist)


@router.post("/items", response_model=WishlistOut, status_code=status.HTTP_201_CREATED)
async def add_wishlist_item(
    body: WishlistItemAdd,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> WishlistOut:
    wishlist = await wishlist_service.get_or_create_wishlist(db, current_user.id)
    wishlist = await wishlist_service.add_item(db, wishlist, body.product_id)
    return await wishlist_service.to_wishlist_out(db, wishlist)


@router.delete("/items/{product_id}", response_model=WishlistOut)
async def remove_wishlist_item(
    product_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> WishlistOut:
    wishlist = await wishlist_service.get_or_create_wishlist(db, current_user.id)
    wishlist = await wishlist_service.remove_item(db, wishlist, product_id)
    return await wishlist_service.to_wishlist_out(db, wishlist)
