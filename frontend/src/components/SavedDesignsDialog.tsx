import { Copy, Database, X } from 'lucide-react';
import type { TableDesign } from '../types';

export function SavedDesignsDialog({ designs, onClose, onOpen }: {
  designs: TableDesign[]; onClose: () => void; onOpen: (design: TableDesign) => void;
}) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="modal-card saved-modal" role="dialog" aria-modal="true" aria-labelledby="saved-modal-title">
      <div className="modal-heading"><span className="modal-icon"><Database size={18} /></span><div><h2 id="saved-modal-title">Saved table designs</h2><p>Open a saved design as a new editable copy.</p></div><button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={16} /></button></div>
      {designs.length ? <div className="saved-design-list">{designs.map((design) => <article key={design.id} className="saved-design-row">
        <span className="saved-design-icon"><Database size={17} /></span><span className="saved-design-info"><strong>{design.name}</strong><small>{design.columns.length} fields · {design.baseObject} · Updated {new Date(design.updatedAt).toLocaleDateString()}</small></span>
        <button className="button secondary compact-button" onClick={() => onOpen(design)}><Copy size={14} /> Open copy</button>
      </article>)}</div> : <div className="empty-state saved-empty"><span className="empty-outline"><Database size={18} /></span><strong>No saved designs</strong><span>Save a table design to make it available here.</span></div>}
      <div className="modal-actions"><button className="button secondary" onClick={onClose}>Close</button></div>
    </section>
  </div>;
}
