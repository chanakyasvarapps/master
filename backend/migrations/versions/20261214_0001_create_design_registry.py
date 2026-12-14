"""Create the persistent table design registry."""

from alembic import op
import sqlalchemy as sa

revision = "20261214_0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "table_designs",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("base_object", sa.String(length=100), nullable=False),
        sa.Column("storage_table", sa.String(length=100), nullable=False),
        sa.Column("columns", sa.JSON(), nullable=False),
        sa.Column("relationships", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("name", name="uq_table_designs_name"),
        sa.UniqueConstraint("storage_table", name="uq_table_designs_storage_table"),
    )


def downgrade() -> None:
    op.drop_table("table_designs")
