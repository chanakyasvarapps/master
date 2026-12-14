import { useState } from 'react';
import { ArrowRight, GitBranch, Link2, Trash2 } from 'lucide-react';
import type { DesignColumn, DesignRelationship, RelationshipInput, TableDesign } from '../types';

export function RelationshipPanel({ relationships, onAdd, onRemove }: {
  relationships: DesignRelationship[]; onAdd: () => void; onRemove: (index: number) => void;
}) {
  return (
    <section className="panel lower-panel" id="relationships">
      <div className="panel-heading lower-heading"><div><h2>Relationships</h2><p>Database links saved with this table.</p></div><button className="button secondary compact-button" onClick={onAdd}><Link2 size={14} /> Add relationship</button></div>
      {relationships.length ? <div className="relationship-list">{relationships.map((relationship, index) => <div className="relationship-row" key={`${relationship.targetDesignId}-${index}`}>
        <span className="relation-endpoint"><strong>This table</strong><small>{relationship.sourceField}</small></span><span className="relation-connector"><GitBranch size={15} /><i /></span><span className="relation-endpoint"><strong>{relationship.targetDesignName}</strong><small>{relationship.targetField}</small></span><span className="cardinality">{relationship.cardinality.replaceAll('-', ' ')}</span><button className="icon-button remove-button" onClick={() => onRemove(index)} aria-label="Remove relationship"><Trash2 size={14} /></button>
      </div>)}</div> : <div className="empty-state relationship-empty"><span className="empty-outline"><GitBranch size={17} /></span><strong>No relationships defined</strong><span>Connect this table to another saved table using compatible key fields.</span><button className="text-action" onClick={onAdd}>Add a relationship <ArrowRight size={14} /></button></div>}
    </section>
  );
}

const exampleValues: Record<string, string[]> = {
  'Person ID': ['P-1001', 'P-1002', 'P-1003'], 'Employee ID': ['E-0101', 'E-0102', 'E-0103'],
  'Legal First Name': ['Avery', 'Jordan', 'Sam'], 'Legal Last Name': ['Morgan', 'Lee', 'Patel'],
  'Preferred Name': ['Avery', 'Jo', 'Sam'], 'Employment ID': ['EMP-201', 'EMP-202', 'EMP-203'],
  'Employment Status': ['Active', 'Active', 'Active'], 'Hire Date': ['2020-06-15', '2019-02-04', '2022-09-19'],
  'Job Title': ['Product Designer', 'Engineering Lead', 'People Analyst'], 'Organization ID': ['ORG-10', 'ORG-20', 'ORG-30'],
  'Organization Name': ['Product', 'Engineering', 'People'], 'Position ID': ['POS-101', 'POS-205', 'POS-309'],
  'Location ID': ['LOC-01', 'LOC-01', 'LOC-02'], 'Location Name': ['Austin HQ', 'Austin HQ', 'Toronto Office'],
};

export function TablePreview({ columns }: { columns: DesignColumn[] }) {
  return <section className="panel lower-panel preview-panel">
    <div className="panel-heading lower-heading"><div><h2>Structure preview</h2><p>Illustrative values help review the selected columns.</p></div><span className="small-count">Illustrative data</span></div>
    {!columns.length ? <div className="empty-state preview-empty"><span>Add fields to preview the table structure.</span></div> : <div className="preview-scroll"><table className="preview-table"><thead><tr>{columns.map((column) => <th key={`${column.sourceObject}-${column.name}`}>{column.name}{column.isPrimaryKey && <span className="primary-key-label">KEY</span>}</th>)}</tr></thead><tbody>{[0, 1, 2].map((row) => <tr key={row}>{columns.map((column) => <td key={`${column.sourceObject}-${column.name}`}>{exampleValues[column.name]?.[row] ?? sampleValue(column)}</td>)}</tr>)}</tbody></table></div>}
    <div className="preview-footnote">Preview values are illustrative only. Saving creates an empty table.</div>
  </section>;
}

function sampleValue(field: DesignColumn): string {
  if (field.dataType === 'Date' || field.dataType === 'Number' || field.dataType === 'Boolean') return '—';
  return 'Sample value';
}

export function RelationshipDialog({ designs, sourceDesignId, sourceColumns, currentRelationships, onClose, onAdd }: {
  designs: TableDesign[]; sourceDesignId: string; sourceColumns: DesignColumn[];
  currentRelationships: DesignRelationship[];
  onClose: () => void; onAdd: (relationship: RelationshipInput) => void;
}) {
  const linkedDesigns = new Set(currentRelationships.map((relationship) => relationship.targetDesignId));
  const availableDesigns = designs.filter((design) => design.id !== sourceDesignId && !linkedDesigns.has(design.id));
  const [targetId, setTargetId] = useState(availableDesigns[0]?.id ?? '');
  const [cardinality, setCardinality] = useState<DesignRelationship['cardinality']>('many-to-one');
  const target = availableDesigns.find((design) => design.id === targetId);
  const sourceKeys = sourceColumns.filter((column) => column.isPrimaryKey);
  const targetCandidates = target?.columns.filter((column) => cardinality === 'one-to-many'
    ? sourceKeys.some((sourceColumn) => sourceColumn.dataType === column.dataType)
    : column.isPrimaryKey) ?? [];
  const [targetColumnName, setTargetColumnName] = useState(targetCandidates[0]?.storageName ?? '');
  const selectedTargetColumn = targetCandidates.find((column) => column.storageName === targetColumnName) ?? targetCandidates[0];
  const compatibleSourceColumns = selectedTargetColumn
    ? sourceColumns.filter((column) => column.dataType === selectedTargetColumn.dataType && (cardinality === 'many-to-one' || column.isPrimaryKey))
    : [];
  const [sourceColumnName, setSourceColumnName] = useState(compatibleSourceColumns[0]?.storageName ?? '');
  const selectedSourceColumn = compatibleSourceColumns.find((column) => column.storageName === sourceColumnName) ?? compatibleSourceColumns[0];

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="relationship-modal-title">
      <div className="modal-heading"><span className="modal-icon"><GitBranch size={18} /></span><div><h2 id="relationship-modal-title">Create table relationship</h2><p>Connect this physical table to another saved table.</p></div><button className="icon-button" onClick={onClose} aria-label="Close dialog">×</button></div>
      {!availableDesigns.length ? <div className="empty-state saved-empty"><span className="empty-outline"><Link2 size={18} /></span><strong>No other tables are available</strong><span>Create and save another table design first, then return here to define the relationship.</span></div> : <div className="modal-form">
        <label>Related table<select value={targetId} onChange={(event) => { setTargetId(event.target.value); setTargetColumnName(''); setSourceColumnName(''); }}>{availableDesigns.map((design) => <option key={design.id} value={design.id}>{design.name} · {design.baseObject}</option>)}</select></label>
        {!targetCandidates.length ? <div className="inline-notice">{cardinality === 'one-to-many' ? 'The source table needs a business key to link this relationship.' : 'The selected table needs a business key. Create it with a key field selected before linking.'}</div> : <>
          <label>{cardinality === 'one-to-many' ? 'Related table field' : 'Target business key'}<select value={selectedTargetColumn?.storageName ?? ''} onChange={(event) => { setTargetColumnName(event.target.value); setSourceColumnName(''); }}>{targetCandidates.map((column) => <option key={column.storageName} value={column.storageName}>{column.name} · {column.dataType}{column.isPrimaryKey ? ' · key' : ''}</option>)}</select></label>
          <label>{cardinality === 'one-to-many' ? 'Source business key' : 'Matching field in this table'}<select value={selectedSourceColumn?.storageName ?? ''} onChange={(event) => setSourceColumnName(event.target.value)}>{compatibleSourceColumns.map((column) => <option key={column.storageName} value={column.storageName}>{column.name} · {column.dataType}{column.isPrimaryKey ? ' · key' : ''}</option>)}</select></label>
          {!compatibleSourceColumns.length && <div className="inline-notice">This table needs a field with the same data type as the selected target key.</div>}
          <label>Relationship cardinality<select value={cardinality} onChange={(event) => { setCardinality(event.target.value as DesignRelationship['cardinality']); setTargetColumnName(''); setSourceColumnName(''); }}><option value="many-to-one">Many to one</option><option value="one-to-many">One to many</option><option value="one-to-one">One to one</option></select></label>
          <div className="link-summary"><span>{selectedSourceColumn?.name ?? 'Choose a compatible field'}</span><ArrowRight size={15} /><span>{target?.name}.{selectedTargetColumn?.name}</span><b>{cardinality.replaceAll('-', ' ')}</b></div>
        </>}
      </div>}
      <div className="modal-actions"><button className="button secondary" onClick={onClose}>Cancel</button><button className="button primary" disabled={!availableDesigns.length || !selectedTargetColumn || !selectedSourceColumn} onClick={() => target && selectedTargetColumn && selectedSourceColumn && onAdd({ targetDesignId: target.id, sourceStorageName: selectedSourceColumn.storageName!, targetStorageName: selectedTargetColumn.storageName!, cardinality })}>Create relationship</button></div>
    </section>
  </div>;
}
