import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from authentication.dependencies import require_role
from database.session import get_db
from models.user import UserRole
from products import category_service
from products.category_schemas import CategoryCreate, CategoryOut, CategoryUpdate, CategoryWithChildren

router = APIRouter(prefix="/categories", tags=["categories"])

_require_admin = require_role(UserRole.ADMIN, UserRole.SUPER_ADMIN)


@router.get("", response_model=list[CategoryWithChildren])
async def list_categories(db: AsyncSession = Depends(get_db)) -> list[CategoryWithChildren]:
    categories = await category_service.list_categories(db)
    by_parent: dict[uuid.UUID | None, list] = {}
    for category in categories:
        by_parent.setdefault(category.parent_id, []).append(category)

    return [
        CategoryWithChildren(
            **CategoryOut.model_validate(category).model_dump(),
            children=[CategoryOut.model_validate(child) for child in by_parent.get(category.id, [])],
        )
        for category in by_parent.get(None, [])
    ]


@router.post("", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
async def create_category(
    body: CategoryCreate,
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(_require_admin),
) -> CategoryOut:
    return await category_service.create_category(db, body)


@router.patch("/{category_id}", response_model=CategoryOut)
async def update_category(
    category_id: uuid.UUID,
    body: CategoryUpdate,
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(_require_admin),
) -> CategoryOut:
    return await category_service.update_category(db, category_id, body)


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_category(
    category_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _current_user=Depends(_require_admin),
) -> None:
    await category_service.delete_category(db, category_id)
