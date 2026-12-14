from __future__ import annotations

import os
import re
import unicodedata
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import (
    Boolean, Column, Date, ForeignKeyConstraint, MetaData, Numeric, String, Table, UniqueConstraint,
    Uuid, select, text, update,
)
from sqlalchemy.exc import IntegrityError
from sqlalchemy.schema import AddConstraint, CreateTable, DropConstraint

from .catalogue import CATALOGUE, get_object
from .database import design_records, engine
from .schemas import DesignRelationshipCreate, TableDesignCreate

app = FastAPI(
    title="Master Data Model API",
    version="0.1.0",
    description="Catalogue, table design, recommendation, and database table creation service.",
)

origins = [item.strip() for item in os.getenv("FRONTEND_ORIGIN", "http://localhost:5173").split(",")]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.get("/api/health")
def health() -> dict[str, str]:
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return {"status": "ok"}


@app.get("/api/catalogue")
def catalogue() -> list[dict]:
    return CATALOGUE


@app.get("/api/designs")
def list_designs() -> list[dict]:
    with engine.connect() as connection:
        rows = connection.execute(select(design_records).order_by(design_records.c.created_at.desc())).mappings().all()
    return [_serialize_design(row) for row in rows]


@app.post("/api/designs", status_code=status.HTTP_201_CREATED)
def create_design(payload: TableDesignCreate) -> dict:
    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="A table design name is required.")
    if get_object(payload.baseObject) is None:
        raise HTTPException(status_code=422, detail="Choose a valid starting catalogue object.")

    normalized_columns = _validate_and_prepare_columns(payload)
    normalized_relationships = []
    design_id = str(uuid4())
    slug = _unique_storage_name(name, set())[:40].rstrip("_") or "table"
    storage_table = f"ns_{slug}_{uuid4().hex[:8]}"
    now = datetime.now(timezone.utc)
    physical_table = _build_physical_table(storage_table, normalized_columns)

    try:
        with engine.begin() as connection:
            duplicate = connection.execute(
                select(design_records.c.id).where(design_records.c.name == name)
            ).first()
            if duplicate:
                raise HTTPException(status_code=409, detail="A design with this name already exists. Choose a unique name.")
            connection.execute(CreateTable(physical_table))
            connection.execute(design_records.insert().values(
                id=design_id,
                name=name,
                base_object=payload.baseObject,
                storage_table=storage_table,
                columns=[column.model_dump() for column in normalized_columns],
                relationships=[relationship.model_dump() for relationship in normalized_relationships],
                created_at=now,
                updated_at=now,
            ))
    except IntegrityError as exc:
        raise HTTPException(status_code=409, detail="A design with this name already exists.") from exc

    return {
        "id": design_id,
        "name": name,
        "baseObject": payload.baseObject,
        "storageTable": storage_table,
        "columns": [column.model_dump() for column in normalized_columns],
        "relationships": [relationship.model_dump() for relationship in normalized_relationships],
        "createdAt": now,
        "updatedAt": now,
    }


@app.post("/api/designs/{design_id}/relationships")
def create_relationship(design_id: str, payload: DesignRelationshipCreate) -> dict:
    with engine.connect() as connection:
        source = connection.execute(select(design_records).where(design_records.c.id == design_id)).mappings().first()
        target = connection.execute(select(design_records).where(design_records.c.id == payload.targetDesignId)).mappings().first()
    if source is None or target is None:
        raise HTTPException(status_code=404, detail="The source or target table design could not be found.")
    if source["id"] == target["id"]:
        raise HTTPException(status_code=422, detail="A table cannot be related to itself.")
    existing = list(source["relationships"])
    if any(item["targetDesignId"] == target["id"] for item in existing):
        raise HTTPException(status_code=409, detail="A relationship to this table already exists.")

    source_column = next((item for item in source["columns"] if item["storageName"] == payload.sourceStorageName), None)
    target_column = next((item for item in target["columns"] if item["storageName"] == payload.targetStorageName), None)
    if source_column is None or target_column is None:
        raise HTTPException(status_code=422, detail="Choose fields that belong to the selected tables.")
    if source_column["dataType"] != target_column["dataType"]:
        raise HTTPException(status_code=422, detail="Relationship fields must use compatible data types.")

    if payload.cardinality in {"many-to-one", "one-to-one"} and not target_column["isPrimaryKey"]:
        raise HTTPException(status_code=422, detail="The target field must be marked as a business key.")
    if payload.cardinality in {"one-to-many", "one-to-one"} and not source_column["isPrimaryKey"]:
        raise HTTPException(status_code=422, detail="The source field must be marked as a business key.")

    relation = {
        "targetDesignId": target["id"],
        "targetDesignName": target["name"],
        "sourceStorageName": source_column["storageName"],
        "targetStorageName": target_column["storageName"],
        "sourceField": source_column["name"],
        "targetField": target_column["name"],
        "cardinality": payload.cardinality,
    }
    existing.append(relation)
    constraint_name = f"fk_{source['id'].replace('-', '')[:12]}_{target['id'].replace('-', '')[:12]}"
    type_map = {
        "Text": String(500), "Number": Numeric(18, 4), "Date": Date(),
        "Boolean": Boolean(), "Email": String(320), "Phone": String(64), "Dropdown": String(200),
    }
    if payload.cardinality == "one-to-many":
        local_design, local_field = target, target_column
        remote_design, remote_field = source, source_column
    else:
        local_design, local_field = source, source_column
        remote_design, remote_field = target, target_column

    ddl_metadata = MetaData()
    local_table = Table(local_design["storage_table"], ddl_metadata, Column(local_field["storageName"], type_map[local_field["dataType"]]))
    remote_table = Table(remote_design["storage_table"], ddl_metadata, Column(remote_field["storageName"], type_map[remote_field["dataType"]]))
    constraint = ForeignKeyConstraint(
        [local_table.c[local_field["storageName"]]],
        [remote_table.c[remote_field["storageName"]]],
        name=constraint_name,
    )
    with engine.begin() as connection:
        connection.execute(AddConstraint(constraint))
        connection.execute(update(design_records).where(design_records.c.id == source["id"]).values(
            relationships=existing,
            updated_at=datetime.now(timezone.utc),
        ))
    with engine.connect() as connection:
        updated = connection.execute(select(design_records).where(design_records.c.id == source["id"])).mappings().one()
    return _serialize_design(updated)


@app.delete("/api/designs/{design_id}/relationships/{target_design_id}")
def delete_relationship(design_id: str, target_design_id: str) -> dict:
    with engine.connect() as connection:
        source = connection.execute(select(design_records).where(design_records.c.id == design_id)).mappings().first()
        target = connection.execute(select(design_records).where(design_records.c.id == target_design_id)).mappings().first()
    if source is None or target is None:
        raise HTTPException(status_code=404, detail="The source or target table design could not be found.")
    existing = list(source["relationships"])
    relationship = next((item for item in existing if item["targetDesignId"] == target["id"]), None)
    if relationship is None:
        raise HTTPException(status_code=404, detail="The relationship was not found.")
    existing = [item for item in existing if item["targetDesignId"] != target["id"]]
    constraint_name = f"fk_{source['id'].replace('-', '')[:12]}_{target['id'].replace('-', '')[:12]}"
    if relationship["cardinality"] == "one-to-many":
        local_design, local_storage = target, relationship["targetStorageName"]
        remote_reference = f"{source['storage_table']}.{relationship['sourceStorageName']}"
    else:
        local_design, local_storage = source, relationship["sourceStorageName"]
        remote_reference = f"{target['storage_table']}.{relationship['targetStorageName']}"
    metadata = MetaData()
    local_table = Table(local_design["storage_table"], metadata, Column(local_storage, String))
    constraint = ForeignKeyConstraint([local_table.c[local_storage]], [remote_reference], name=constraint_name)
    with engine.begin() as connection:
        connection.execute(DropConstraint(constraint))
        connection.execute(update(design_records).where(design_records.c.id == source["id"]).values(
            relationships=existing,
            updated_at=datetime.now(timezone.utc),
        ))
    with engine.connect() as connection:
        updated = connection.execute(select(design_records).where(design_records.c.id == source["id"])).mappings().one()
    return _serialize_design(updated)


def _validate_and_prepare_columns(payload: TableDesignCreate):
    from .schemas import DesignColumn

    used: set[tuple[str, str]] = set()
    storage_names: set[str] = set()
    prepared = []
    primary_keys = 0
    for column in payload.columns:
        source = get_object(column.sourceObject)
        catalogue_field = next((field for field in source["fields"] if field["name"] == column.name), None) if source else None
        if catalogue_field is None:
            raise HTTPException(status_code=422, detail=f"Field '{column.name}' is not available on '{column.sourceObject}'.")
        if catalogue_field["dataType"] != column.dataType:
            raise HTTPException(status_code=422, detail=f"The data type for '{column.name}' does not match the catalogue.")
        key = (column.sourceObject, column.name)
        if key in used:
            raise HTTPException(status_code=422, detail=f"Field '{column.name}' is included more than once.")
        used.add(key)
        if column.isPrimaryKey:
            primary_keys += 1
        storage_name = _unique_storage_name(column.name, storage_names)
        prepared.append(DesignColumn(**column.model_dump(), storageName=storage_name))
    if primary_keys > 1:
        raise HTTPException(status_code=422, detail="Select no more than one business key field.")
    return prepared


def _build_physical_table(table_name: str, columns: list) -> Table:
    metadata = MetaData()
    physical_columns = [Column("record_id", Uuid(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))]
    unique_columns = []
    type_map = {
        "Text": lambda: String(500),
        "Number": lambda: Numeric(18, 4),
        "Date": Date,
        "Boolean": Boolean,
        "Email": lambda: String(320),
        "Phone": lambda: String(64),
        "Dropdown": lambda: String(200),
    }
    for item in columns:
        sql_type = type_map[item.dataType]()
        physical_columns.append(Column(item.storageName, sql_type, nullable=not item.isPrimaryKey))
        if item.isPrimaryKey:
            unique_columns.append(item.storageName)
    constraints = [UniqueConstraint(column, name=f"uq_{table_name}_{column}") for column in unique_columns]
    return Table(table_name, metadata, *physical_columns, *constraints)


def _unique_storage_name(label: str, used: set[str]) -> str:
    normalized = unicodedata.normalize("NFKD", label).encode("ascii", "ignore").decode("ascii")
    base = re.sub(r"[^a-zA-Z0-9]+", "_", normalized).strip("_").lower() or "field"
    base = base[:42]
    candidate = base
    suffix = 2
    while candidate in used or candidate == "record_id":
        candidate = f"{base[:38]}_{suffix}"
        suffix += 1
    used.add(candidate)
    return candidate


def _serialize_design(row) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "baseObject": row["base_object"],
        "storageTable": row["storage_table"],
        "columns": row["columns"],
        "relationships": row["relationships"],
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
    }
