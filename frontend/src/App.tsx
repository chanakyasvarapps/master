import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, type DragEndEvent, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { AlertCircle, ArrowDownToLine, Check, Database, Plus, Save } from 'lucide-react';
import { api } from './api/client';
import { AppShell } from './components/AppShell';
import { FieldCatalogue } from './components/FieldCatalogue';
import { TableDesigner } from './components/TableDesigner';
import { RecommendationsPanel } from './components/RecommendationsPanel';
import { RelationshipDialog, RelationshipPanel, TablePreview } from './components/ModelDetails';
import { SavedDesignsDialog } from './components/SavedDesignsDialog';
import type { CatalogueField, CatalogueObject, DesignColumn, DesignRelationship, RelationshipInput, TableDesign } from './types';

export default function App() {
  const [catalogue, setCatalogue] = useState<CatalogueObject[]>([]);
  const [designs, setDesigns] = useState<TableDesign[]>([]);
  const [baseObject, setBaseObject] = useState('Person');
  const [tableName, setTableName] = useState('employee_profile');
  const [columns, setColumns] = useState<DesignColumn[]>([]);
  const [relationships, setRelationships] = useState<DesignRelationship[]>([]);
  const [activeDesignId, setActiveDesignId] = useState<string | null>(null);
  const [storageTable, setStorageTable] = useState('');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [apiStatus, setApiStatus] = useState('Connecting');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showSaved, setShowSaved] = useState(false);
  const [showRelationship, setShowRelationship] = useState(false);
  const [dragLabel, setDragLabel] = useState('');

  const activeObject = useMemo(() => catalogue.find((object) => object.name === baseObject), [catalogue, baseObject]);
  const selectedKeys = useMemo(() => new Set(columns.map((column) => `${column.sourceObject}::${column.name}`)), [columns]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  useEffect(() => {
    let active = true;
    Promise.all([api.catalogue(), api.designs(), api.health()])
      .then(([objects, savedDesigns]) => {
        if (!active) return;
        setCatalogue(objects);
        setDesigns(savedDesigns);
        setApiStatus('API connected');
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setApiStatus('API unavailable');
        setError(reason instanceof Error ? reason.message : 'Unable to connect to the application service.');
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const addField = (objectName: string, field: CatalogueField) => {
    if (activeDesignId) return;
    if (selectedKeys.has(`${objectName}::${field.name}`)) return;
    setColumns((current) => [...current, { ...field, sourceObject: objectName, isPrimaryKey: false }]);
    setSaved(false);
    setNotice(`${field.name} added to the design.`);
  };

  const onDragEnd = (event: DragEndEvent) => {
    setDragLabel('');
    const { active, over } = event;
    if (!over) return;
    const dragData = active.data.current;
    if (dragData?.kind === 'catalogue-field') {
      const data = dragData as { kind: string; objectName: string; field: CatalogueField };
      addField(data.objectName, data.field);
      return;
    }
    if (active.id !== over.id) {
      setColumns((current) => {
        const from = current.findIndex((column) => `${column.sourceObject}::${column.name}` === active.id);
        const to = current.findIndex((column) => `${column.sourceObject}::${column.name}` === over.id);
        return from < 0 || to < 0 ? current : arrayMove(current, from, to);
      });
      setSaved(false);
    }
  };

  const toggleKey = (index: number) => {
    setColumns((current) => current.map((column, position) => ({ ...column, isPrimaryKey: position === index ? !column.isPrimaryKey : false })));
    setSaved(false);
  };

  const saveDesign = async () => {
    setError('');
    if (!tableName.trim()) return setError('Enter a name for the table design.');
    if (!columns.length) return setError('Add at least one field before creating a table.');
    setSaving(true);
    try {
      const created = await api.createDesign({ name: tableName.trim(), baseObject, columns });
      setDesigns((current) => [created, ...current.filter((item) => item.id !== created.id)]);
      setActiveDesignId(created.id);
      setStorageTable(created.storageTable);
      setRelationships(created.relationships);
      setSaved(true);
      setNotice(`Table “${created.name}” was created and saved.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save the table design.');
    } finally {
      setSaving(false);
    }
  };

  const openCopy = (design: TableDesign) => {
    setTableName(`Copy of ${design.name}`);
    setActiveDesignId(null);
    setStorageTable('');
    setBaseObject(design.baseObject);
    setColumns(design.columns.map((column) => ({ ...column })));
    setRelationships([]);
    setSaved(false);
    setShowSaved(false);
    setNotice(`Opened a copy of ${design.name}. Save it to create a separate table.`);
  };

  const clearFields = () => { setColumns([]); setSaved(false); };
  const openRelationshipDialog = () => {
    if (!activeDesignId) {
      setError('Create this table first. Relationships connect saved database tables.');
      return;
    }
    setShowRelationship(true);
  };

  const addRelationship = async (relationship: RelationshipInput) => {
    if (!activeDesignId) return;
    setError('');
    try {
      const updated = await api.createRelationship(activeDesignId, relationship);
      setRelationships(updated.relationships);
      setDesigns((current) => current.map((design) => design.id === updated.id ? updated : design));
      setShowRelationship(false);
      setNotice('Database relationship created successfully.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to create the database relationship.');
    }
  };

  const removeRelationship = async (index: number) => {
    if (!activeDesignId) return;
    const relationship = relationships[index];
    try {
      const updated = await api.deleteRelationship(activeDesignId, relationship.targetDesignId);
      setRelationships(updated.relationships);
      setDesigns((current) => current.map((design) => design.id === updated.id ? updated : design));
      setNotice('Database relationship removed.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to remove the database relationship.');
    }
  };

  const exportDesign = () => {
    const payload = { name: tableName, baseObject, columns, relationships };
    const file = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const anchor = document.createElement('a');
    anchor.href = URL.createObjectURL(file);
    anchor.download = `${tableName.trim().replace(/[^a-z0-9-_]+/gi, '_') || 'table-design'}.json`;
    anchor.click();
    URL.revokeObjectURL(anchor.href);
  };

  const browseObject = (name: string) => setBaseObject(name);

  return <AppShell savedCount={designs.length} status={apiStatus} onShowSaved={() => setShowSaved(true)}>
    <div className="workspace-content" id="workspace">
      <section className="page-heading">
        <div><span className="overline">DATA MODELING</span><h1>Table designer</h1><p>Build reusable table structures from a catalogue of objects and fields.</p></div>
        <div className="heading-actions"><button className="button secondary" onClick={() => { setTableName('employee_profile'); setBaseObject(catalogue[0]?.name ?? 'Person'); setColumns([]); setRelationships([]); setActiveDesignId(null); setStorageTable(''); setSaved(false); }}><Plus size={15} /> New design</button><button className="button secondary" onClick={exportDesign}><ArrowDownToLine size={15} /> Export JSON</button><button className="button primary" onClick={saveDesign} disabled={saving || loading || saved}><Save size={15} /> {saving ? 'Creating…' : saved ? 'Table created' : 'Create table'}</button></div>
      </section>
      {error && <div className="alert-message error-message"><AlertCircle size={16} /><span>{error}</span><button onClick={() => setError('')} aria-label="Dismiss error">×</button></div>}
      {notice && <div className="alert-message success-message"><Check size={15} /><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Dismiss message">×</button></div>}
      <section className="overview-stats">
        <Metric label="Catalogue objects" value={catalogue.length} icon={<Database size={17} />} />
        <Metric label="Available fields" value={catalogue.reduce((sum, object) => sum + object.fields.length, 0)} icon={<span className="metric-letters">Aa</span>} />
        <Metric label="Selected columns" value={columns.length} icon={<Plus size={17} />} />
        <Metric label="Defined relationships" value={relationships.length} icon={<span className="metric-letters">↔</span>} />
      </section>
      {loading ? <div className="loading-panel">Connecting to the Master API…</div> : catalogue.length > 0 && <DndContext sensors={sensors} onDragStart={({ active }) => setDragLabel((active.data.current?.field as CatalogueField | undefined)?.name ?? '')} onDragEnd={onDragEnd} onDragCancel={() => setDragLabel('')}>
        <div className="builder-grid">
          <FieldCatalogue objects={catalogue} activeObject={baseObject} locked={Boolean(activeDesignId)} selected={selectedKeys} onAdd={addField} />
          <TableDesigner name={tableName} baseObject={baseObject} storageTable={storageTable} columns={columns} saved={saved} locked={Boolean(activeDesignId)} onNameChange={(name) => { setTableName(name); setSaved(false); }} onBaseObjectChange={(name) => { setBaseObject(name); setSaved(false); }} onToggleKey={toggleKey} onRemove={(index) => { setColumns((current) => current.filter((_, position) => position !== index)); setSaved(false); }} onClear={clearFields} onAddRelationship={openRelationshipDialog} objects={catalogue.map((object) => object.name)} />
          <RecommendationsPanel object={activeObject} columns={columns} locked={Boolean(activeDesignId)} onAddField={addField} onBrowseObject={browseObject} />
        </div>
        <div className="details-grid"><RelationshipPanel relationships={relationships} onAdd={openRelationshipDialog} onRemove={removeRelationship} /><TablePreview columns={columns} /></div>
        <DragOverlay>{dragLabel && <div className="drag-overlay">{dragLabel}</div>}</DragOverlay>
      </DndContext>}
    </div>
    {showRelationship && activeDesignId && <RelationshipDialog designs={designs} sourceDesignId={activeDesignId} sourceColumns={columns} currentRelationships={relationships} onClose={() => setShowRelationship(false)} onAdd={addRelationship} />}
    {showSaved && <SavedDesignsDialog designs={designs} onClose={() => setShowSaved(false)} onOpen={openCopy} />}
  </AppShell>;
}

function Metric({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return <article className="metric-card"><div><span>{label}</span><strong>{value}</strong></div><i>{icon}</i></article>;
}
