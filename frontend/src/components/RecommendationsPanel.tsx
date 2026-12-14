import { ArrowRight, ArrowUpRight, Lightbulb, Plus, Sparkles } from 'lucide-react';
import type { CatalogueObject, DesignColumn } from '../types';

interface Props {
  object?: CatalogueObject;
  columns: DesignColumn[];
  locked: boolean;
  onAddField: (objectName: string, field: CatalogueObject['fields'][number]) => void;
  onBrowseObject: (objectName: string) => void;
}

export function RecommendationsPanel({ object, columns, locked, onAddField, onBrowseObject }: Props) {
  if (!object) return null;
  const selected = new Set(columns.filter((column) => column.sourceObject === object.name).map((column) => column.name));
  const fields = object.fields.filter((field) => !selected.has(field.name)).slice(0, 4);
  return (
    <aside className="panel recommendations-panel">
      <div className="panel-heading">
        <div><h2>Recommendations</h2><p>Suggested from catalogue definitions.</p></div>
        <span className="recommendation-mark"><Sparkles size={16} /></span>
      </div>
      <div className="recommendation-group">
        <div className="section-label"><span>Fields to consider</span><span>BASED ON {object.name.toUpperCase()}</span></div>
        {fields.length ? fields.map((field) => {
          const rationale = field.name.includes('ID')
            ? 'Identifier fields can provide a join key for related data.'
            : field.dataType === 'Date'
              ? 'Date fields help describe when a record is effective.'
              : field.description;
          return <article className="recommendation-card" key={field.name}>
            <div className="recommendation-title"><span className="recommendation-icon"><Lightbulb size={14} /></span><strong>{field.name}</strong><span className="type-pill">{field.dataType}</span></div>
            <p>{rationale}</p>
            <button className="text-action" disabled={locked} onClick={() => onAddField(object.name, field)}><Plus size={14} /> Add field</button>
          </article>;
        }) : <div className="empty-state compact"><strong>All fields selected</strong><span>Every field in this object is already in the design.</span></div>}
      </div>
      <div className="recommendation-group linked-objects">
        <div className="section-label"><span>Related objects</span><span>{object.relationships.length} CATALOGUE LINKS</span></div>
        {object.relationships.length ? object.relationships.slice(0, 4).map((relationship) => (
          <article className="related-card" key={`${object.name}-${relationship.object}-${relationship.sourceField}`}>
            <div className="related-card-top"><span className="related-object-mark"><ArrowUpRight size={14} /></span><strong>{relationship.object}</strong><span className="cardinality">{relationship.cardinality.replaceAll('-', ' ')}</span></div>
            <p>{relationship.rationale}</p>
            <div className="related-card-bottom"><span>{relationship.sourceField} <ArrowRight size={12} /> {relationship.targetField}</span><button className="text-action" disabled={locked} onClick={() => onBrowseObject(relationship.object)}>Browse fields</button></div>
          </article>
        )) : <div className="empty-state compact"><span>No related objects are defined for this catalogue entry.</span></div>}
      </div>
      <div className="recommendation-method"><strong>Recommendation method</strong><span>Rules use field types and relationships defined in the sample catalogue. Review suggested links before saving.</span></div>
    </aside>
  );
}
