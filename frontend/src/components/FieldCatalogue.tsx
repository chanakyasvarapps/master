import { useEffect, useMemo, useState } from 'react';
import { Search, ChevronDown, ChevronRight, Plus, TableProperties } from 'lucide-react';
import { useDraggable } from '@dnd-kit/core';
import type { CatalogueField, CatalogueObject } from '../types';

interface Props {
  objects: CatalogueObject[];
  activeObject: string;
  locked: boolean;
  selected: Set<string>;
  onAdd: (objectName: string, field: CatalogueField) => void;
}

function DraggableField({ objectName, field, selected, locked, onAdd }: {
  objectName: string; field: CatalogueField; selected: boolean; locked: boolean;
  onAdd: (objectName: string, field: CatalogueField) => void;
}) {
  const id = `${objectName}::${field.name}`;
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id,
    data: { kind: 'catalogue-field', objectName, field },
    disabled: selected || locked,
  });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  return (
    <button ref={setNodeRef} style={style} className={`catalogue-field ${isDragging ? 'dragging' : ''} ${selected ? 'already-added' : ''}`}
      onClick={() => !selected && !locked && onAdd(objectName, field)} {...listeners} {...attributes}>
      <span className="field-type-mark">{field.dataType.slice(0, 2).toUpperCase()}</span>
      <span className="field-copy"><strong>{field.name}</strong><small>{field.dataType}</small></span>
      {selected ? <span className="added-mark">Added</span> : <Plus size={14} className="field-add-icon" />}
    </button>
  );
}

export function FieldCatalogue({ objects, activeObject, locked, selected, onAdd }: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [expanded, setExpanded] = useState('Person');
  useEffect(() => { setExpanded(activeObject); }, [activeObject]);
  const categories = ['All', ...new Set(objects.map((object) => object.category))];
  const filtered = useMemo(() => objects.filter((object) => {
    const categoryMatch = category === 'All' || object.category === category;
    const queryMatch = `${object.name} ${object.description} ${object.fields.map((field) => field.name).join(' ')}`
      .toLowerCase().includes(query.toLowerCase());
    return categoryMatch && queryMatch;
  }), [objects, category, query]);

  return (
    <section className="panel catalogue-panel" id="catalogue">
      <div className="panel-heading">
        <div><h2>Data catalogue</h2><p>Browse objects and fields available for your design.</p></div>
        <span className="small-count">{objects.length} objects</span>
      </div>
      <label className="catalogue-search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search objects or fields" /></label>
      <div className="category-tabs" role="tablist" aria-label="Catalogue categories">
        {categories.map((item) => <button key={item} className={category === item ? 'selected' : ''} onClick={() => setCategory(item)}>{item}</button>)}
      </div>
      <div className="catalogue-scroll">
        {filtered.map((object) => {
          const isExpanded = expanded === object.name || Boolean(query);
          return <div className="catalogue-object" key={object.name}>
            <button className={`object-row ${expanded === object.name ? 'active' : ''}`} onClick={() => setExpanded(expanded === object.name ? '' : object.name)}>
              <span className="object-symbol"><TableProperties size={15} /></span>
              <span className="object-copy"><strong>{object.name}</strong><small>{object.description}</small></span>
              <span className="object-count">{object.fields.length}</span>
              {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
            {isExpanded && <div className="object-fields">{object.fields.filter((field) => !query || `${object.name} ${field.name} ${field.dataType}`.toLowerCase().includes(query.toLowerCase())).map((field) => (
              <DraggableField key={`${object.name}-${field.name}`} objectName={object.name} field={field} selected={selected.has(`${object.name}::${field.name}`)} locked={locked} onAdd={onAdd} />
            ))}</div>}
          </div>;
        })}
        {!filtered.length && <div className="empty-state compact"><strong>No matches</strong><span>Try a different object or field name.</span></div>}
      </div>
      <div className="catalogue-footer"><span>Drag a field to add it, or select it.</span><span>Sample catalogue</span></div>
    </section>
  );
}
