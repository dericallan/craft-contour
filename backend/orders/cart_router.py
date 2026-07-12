import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from authentication.dependencies import get_current_user, get_current_user_optional
from database.session import get_db
from models.cart import Cart
from models.user import User
from orders import cart_service
from orders.cart_schemas import CartItemAdd, CartItemUpdate, CartMergeRequest, CartOut

router = APIRouter(prefix="/cart", tags=["cart"])


async def _resolve_cart(
    session_id: str | None, db: AsyncSession, current_user: User | None
) -> Cart:
    return await cart_service.get_or_create_cart(
        db, user_id=current_user.id if current_user else None, session_id=session_id
    )


@router.get("", response_model=CartOut)
async def get_cart(
    session_id: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
) -> CartOut:
    cart = await _resolve_cart(session_id, db, current_user)
    return await cart_service.build_cart_out(db, cart)


@router.post("/items", response_model=CartOut, status_code=status.HTTP_201_CREATED)
async def add_cart_item(
    body: CartItemAdd,
    session_id: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
) -> CartOut:
    cart = await _resolve_cart(session_id, db, current_user)
    cart = await cart_service.add_item(db, cart, body.product_id, body.variant_id, body.quantity)
    return await cart_service.build_cart_out(db, cart)


@router.patch("/items/{item_id}", response_model=CartOut)
async def update_cart_item(
    item_id: uuid.UUID,
    body: CartItemUpdate,
    session_id: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
) -> CartOut:
    cart = await _resolve_cart(session_id, db, current_user)
    cart = await cart_service.update_item(db, cart, item_id, body.quantity)
    return await cart_service.build_cart_out(db, cart)


@router.delete("/items/{item_id}", response_model=CartOut)
async def remove_cart_item(
    item_id: uuid.UUID,
    session_id: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_current_user_optional),
) -> CartOut:
    cart = await _resolve_cart(session_id, db, current_user)
    cart = await cart_service.remove_item(db, cart, item_id)
    return await cart_service.build_cart_out(db, cart)


@router.post("/merge", response_model=CartOut)
async def merge_cart(
    body: CartMergeRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CartOut:
    cart = await cart_service.merge_guest_cart_into_user(db, session_id=body.session_id, user=current_user)
    return await cart_service.build_cart_out(db, cart)
