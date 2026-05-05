"""add_is_super_admin

Revision ID: dbc2e523ff22
Revises: 37a35b74c9bc
Create Date: 2026-05-02 20:52:55.264206

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'dbc2e523ff22'
down_revision: Union[str, Sequence[str], None] = '37a35b74c9bc'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add is_super_admin column with default False
    op.add_column('users', sa.Column('is_super_admin', sa.Boolean(), server_default=sa.text('false'), nullable=False))
    
    # Set the Super-Admin
    op.execute("UPDATE users SET is_super_admin = true, is_admin = true WHERE email = 'msaad.tcs@gmail.com'")


def downgrade() -> None:
    op.drop_column('users', 'is_super_admin')
