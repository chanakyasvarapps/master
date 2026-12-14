import { useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Database, GripVertical, KeyRound, Plus, Trash2 } from 'lucide-react';
import type { DesignColumn } from '../types';

interface Props {
  name: string;
  baseObject: string;
  storageTable: string;
  columns: DesignColumn[];
  saved: boolean;
  locked: boolean;
  onNameChange: (name: string) => void;
  onBaseObjectChange: (name: string) => void;
  onToggleKey: (index: number) => void;
  onRemove: (index: number) => void;
  onClear: () => void;
  onAddRelationship: () => void;
  objects: string[];
}

function SortableColumn({ column, index, locked, onToggleKey, onRemove }: {
  column: DesignColumn; index: number; locked: boolean; onToggleKey: (index: number) => void; onRemove: (index: number) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: `${column.sourceObject}::${column.name}`, disabled: locked });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`design-column ${isDragging ? 'dragging' : ''}`}>
      <button className="drag-handle" aria-label={`Reorder ${column.name}`} {...attributes} {...listeners}><GripVertical size={16} /></button>
      <span className="column-order">{String(index + 1).padStart(2, '0')}</span>
      <span className="column-copy"><strong>{column.name}</strong><small>{column.sourceObject}</small></span>
      <span className="type-pill">{column.dataType}</span>
      <button className={`icon-button key-button ${column.isPrimaryKey ? 'is-key' : ''}`} title="Mark as business key" aria-label={`Mark ${column.name} as business key`} onClick={() => onToggleKey(index)} disabled={locked}><KeyRound size={15} /></button>
      <button className="icon-button remove-button" title="Remove field" aria-label={`Remove ${column.name}`} onClick={() => onRemove(index)} disabled={locked}><Trash2 size={15} /></button>
    </div>
  );
}

export function TableDesigner({ name, baseObject, storageTable, columns, saved, locked, onNameChange, onBaseObjectChange, onToggleKey, onRemove, onClear, onAddRelationship, objects }: Props) {
  const { isOver, setNodeRef } = useDroppable({ id: 'table-drop-area' });
  return (
    <section className="panel designer-panel" id="designer">
      <div className="panel-heading">
        <div><h2>Table structure</h2><p>Arrange columns and select a business key.</p></div>
        <span className={`status-pill ${saved ? 'saved' : 'draft'}`}>{saved ? 'Saved' : 'Draft'}</span>
      </div>
      <div className="design-controls">
        <label className="table-name-field"><span>Table name</span><input value={name} onChange={(event) => onNameChange(event.target.value)} placeholder="e.g. employee_profile" readOnly={locked} /></label>
        <label className="base-object-field"><span>Starting object</span><select value={baseObject} onChange={(event) => onBaseObjectChange(event.target.value)} disabled={locked}>{objects.map((object) => <option key={object}>{object}</option>)}</select></label>
      </div>
      <div ref={setNodeRef} className={`table-drop-area ${isOver ? 'is-over' : ''}`}>
        {columns.length === 0 ? <div className="drop-placeholder"><span className="drop-icon"><Database size={20} /></span><strong>Add fields to define your table</strong><span>Select a catalogue field or drag one into this area.</span></div> : (
          <SortableContext items={columns.map((column) => `${column.sourceObject}::${column.name}`)} strategy={verticalListSortingStrategy}>
            <div className="design-columns">{columns.map((column, index) => <SortableColumn key={`${column.sourceObject}::${column.name}`} column={column} index={index} locked={locked} onToggleKey={onToggleKey} onRemove={onRemove} />)}</div>
          </SortableContext>
        )}
      </div>
      <div className="designer-actions"><span>{locked ? 'Saved table structures are immutable. Open a copy to make changes.' : 'Drag to reorder columns. Mark one field as the business key.'}</span><div><button className="button secondary compact-button" onClick={onClear} disabled={locked}>Clear fields</button><button className="button secondary compact-button" onClick={onAddRelationship} disabled={!locked}><Plus size={14} /> Relationship</button></div></div>
      <div className="prototype-note"><span className="note-dot" /><span>{locked ? <>PostgreSQL table <code>{storageTable}</code> is created and empty.</> : 'Create table saves this design and creates an empty PostgreSQL table.'}</span></div>
    </section>
  );
}
