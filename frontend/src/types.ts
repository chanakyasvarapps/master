export type DataType = 'Text' | 'Number' | 'Date' | 'Boolean' | 'Email' | 'Phone' | 'Dropdown';

export interface CatalogueField {
  name: string;
  dataType: DataType;
  description: string;
}

export interface CatalogueLink {
  object: string;
  sourceField: string;
  targetField: string;
  cardinality: 'one-to-one' | 'one-to-many' | 'many-to-one';
  rationale: string;
}

export interface CatalogueObject {
  name: string;
  category: string;
  description: string;
  fields: CatalogueField[];
  relationships: CatalogueLink[];
}

export interface DesignColumn extends CatalogueField {
  sourceObject: string;
  isPrimaryKey: boolean;
}

export interface DesignRelationship {
  targetDesignId: string;
  targetDesignName: string;
  sourceStorageName: string;
  targetStorageName: string;
  sourceField: string;
  targetField: string;
  cardinality: CatalogueLink['cardinality'];
}

export type RelationshipInput = Pick<DesignRelationship, 'targetDesignId' | 'sourceStorageName' | 'targetStorageName' | 'cardinality'>;

export interface TableDesign {
  id: string;
  name: string;
  baseObject: string;
  storageTable: string;
  columns: DesignColumn[];
  relationships: DesignRelationship[];
  createdAt: string;
  updatedAt: string;
}

export interface TableDesignInput {
  name: string;
  baseObject: string;
  columns: DesignColumn[];
}
