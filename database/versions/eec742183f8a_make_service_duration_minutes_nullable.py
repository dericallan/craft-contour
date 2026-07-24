"""make service duration_minutes nullable

Revision ID: eec742183f8a
Revises: 17ba35644bec
Create Date: 2026-07-23 00:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'eec742183f8a'
down_revision: Union[str, None] = '17ba35644bec'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Business requirement: services can be created without a fixed duration
    # (e.g. bespoke makeup services priced per booking, not per time slot).
    op.alter_column('services', 'duration_minutes', existing_type=sa.Integer(), nullable=True)


def downgrade() -> None:
    op.alter_column('services', 'duration_minutes', existing_type=sa.Integer(), nullable=False)
