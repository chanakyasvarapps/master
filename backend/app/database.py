from __future__ import annotations

import os

from sqlalchemy import JSON, DateTime, MetaData, String, Table, Column, UniqueConstraint, create_engine, func

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://master:master_dev@localhost:5432/master",
)
engine = create_engine(DATABASE_URL, pool_pre_ping=True)
metadata = MetaData()

design_records = Table(
    "table_designs",
    metadata,
    Column("id", String(36), primary_key=True),
    Column("name", String(120), nullable=False),
    Column("base_object", String(100), nullable=False),
    Column("storage_table", String(100), nullable=False),
    Column("columns", JSON, nullable=False),
    Column("relationships", JSON, nullable=False),
    Column("created_at", DateTime(timezone=True), nullable=False, server_default=func.now()),
    Column("updated_at", DateTime(timezone=True), nullable=False, server_default=func.now()),
    UniqueConstraint("name", name="uq_table_designs_name"),
    UniqueConstraint("storage_table", name="uq_table_designs_storage_table"),
)


