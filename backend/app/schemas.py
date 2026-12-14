from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

DataType = Literal["Text", "Number", "Date", "Boolean", "Email", "Phone", "Dropdown"]
Cardinality = Literal["one-to-one", "one-to-many", "many-to-one"]


class CatalogueField(BaseModel):
    name: str
    dataType: DataType
    description: str


class CatalogueRelationship(BaseModel):
    object: str
    sourceField: str
    targetField: str
    cardinality: Cardinality
    rationale: str


class CatalogueObject(BaseModel):
    name: str
    category: str
    description: str
    fields: list[CatalogueField]
    relationships: list[CatalogueRelationship]


class DesignColumnInput(CatalogueField):
    sourceObject: str
    isPrimaryKey: bool = False


class DesignColumn(DesignColumnInput):
    storageName: str


class DesignRelationship(BaseModel):
    targetDesignId: str
    targetDesignName: str
    sourceStorageName: str
    targetStorageName: str
    sourceField: str
    targetField: str
    cardinality: Cardinality


class DesignRelationshipCreate(BaseModel):
    targetDesignId: str
    sourceStorageName: str
    targetStorageName: str
    cardinality: Cardinality


class TableDesignCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    baseObject: str
    columns: list[DesignColumnInput] = Field(min_length=1, max_length=200)


class TableDesign(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    baseObject: str
    storageTable: str
    columns: list[DesignColumn]
    relationships: list[DesignRelationship]
    createdAt: datetime
    updatedAt: datetime
