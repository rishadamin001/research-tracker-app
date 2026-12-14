import { useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, FileDown, List, Pencil, Plus } from 'lucide-react';
import type { Project } from '@/lib/model';
import { currentWritingStudio, writingBody, writingSections, type ManuscriptOutline as Outline, type WritingSectionId } from '@/lib/writing-studio';
import { AtlasDialog } from '@/components/shared/AtlasDialog';

export function ManuscriptOutline({ project, active, open, apply, references, search }: {
  search: ReactNode; project: Project; active: WritingSectionId; open: (id: WritingSectionId) => void;
  apply: (outline: Outline, removed?: WritingSectionId) => void; references: () => void;
}) {
  const studio = currentWritingStudio(project);
  const outline = writingSections(project).map(({id, title}) => ({id, title}));
  const index = outline.findIndex(item => item.id === active);
  const current = outline[index];
  const [editing, setEditing] = useState<'add' | 'rename' | 'remove'>();
  const [title, setTitle] = useState('');
  const removable = !studio.comments?.some(c => c.section === active) && active.startsWith('custom-') && !writingBody(project, active).trim() && !studio.evidenceLinks.some(link => link.sectionId === active);
  function move(offset: number) {
    const updated = [...outline];
    [updated[index], updated[index + offset]] = [updated[index + offset], updated[index]];
    apply(updated);
  }
  return <div className="manuscript-outline">
    <h3><List size={16} aria-hidden="true" /> Manuscript outline</h3>
    {search}
    <nav className="writing-section-nav" aria-label="Manuscript sections">
      {outline.map(item => <button type="button" key={item.id} aria-pressed={item.id === active} onClick={() => open(item.id)}>
        {item.title}<small>{writingBody(project, item.id).trim() ? 'Draft' : 'Empty'}{studio.evidenceLinks.some(link => link.sectionId === item.id) ? ' · Evidence linked' : ''}</small>
      </button>)}
    </nav>
    <div className="button-row manuscript-outline-actions">
      <button type="button" className="icon-button" aria-label="Move section up" title="Move section up" disabled={index < 1} onClick={() => move(-1)}><ArrowUp size={17} aria-hidden="true" /></button>
      <button type="button" className="icon-button" aria-label="Move section down" title="Move section down" disabled={index < 0 || index === outline.length - 1} onClick={() => move(1)}><ArrowDown size={17} aria-hidden="true" /></button>
      <button type="button" className="button secondary small" aria-haspopup="dialog" onClick={() => { setTitle(current.title); setEditing('rename'); }}><Pencil size={16} aria-hidden="true" />Rename</button>
      <button type="button" className="button secondary small" aria-haspopup="dialog" disabled={outline.length === 30} onClick={() => { setTitle(''); setEditing('add'); }}><Plus size={16} aria-hidden="true" /> Add section</button>
      {removable && <button type="button" className="text-button danger" onClick={() => setEditing('remove')}>Remove empty section</button>}
    </div>
    <button type="button" className="button secondary small manuscript-reference-action" onClick={references}><FileDown size={16} aria-hidden="true" />References and exports</button>
    {editing && <AtlasDialog title={editing === 'remove' ? 'Remove empty section?' : editing === 'add' ? 'Add manuscript section' : 'Rename manuscript section'} onClose={() => setEditing(undefined)}>
      {editing === 'remove' ? <>
        <p>{current.title} has no draft text or linked evidence.</p>
        <button type="button" className="button danger" disabled={!removable} onClick={() => { apply(outline.filter(item => item.id !== active), active); open('introduction'); setEditing(undefined); }}>Remove section</button>
      </> : <form onSubmit={event => {
        event.preventDefault();
        if (!title.trim()) return;
        const newId = `custom-${crypto.randomUUID()}` as const;
        apply(editing === 'add' ? [...outline, { id: newId, title: title.trim() }] : outline.map(item => item.id === active ? { ...item, title: title.trim() } : item));
        if (editing === 'add') open(newId);
        setEditing(undefined);
      }}>
        <label className="field"><span>Section title</span><input data-initial-focus value={title} maxLength={120} onChange={event => setTitle(event.target.value)} required /></label>
        <button type="submit" className="button" disabled={!title.trim()}>Save section</button>
      </form>}
    </AtlasDialog>}
  </div>;
}
