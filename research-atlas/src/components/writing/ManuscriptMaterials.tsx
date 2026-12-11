import { useState } from 'react';
import type { Project } from '@/lib/model';
import { manuscriptMaterialLimit, type ManuscriptSetup } from '@/lib/writing-studio';

type Selection = NonNullable<ManuscriptSetup['materials']>;
type Group = { key: keyof Selection; title: string; entries: { id: string; label: string }[] };

export function manuscriptMaterials(project: Project): Group[] {
  const group = (key: keyof Selection, title: string, entries: Group['entries']): Group => ({
    key, title, entries: [...new Map(entries.filter(item => item.id).map(item => [item.id, item])).values()],
  });
  const papers = project.papers.filter(paper => paper.decision !== 'exclude' && !paper.isRetracted);
  return [
    group('papers', 'Saved papers', papers.map(paper => ({ id: paper.id, label: paper.title }))),
    group('evidence', 'Recorded evidence', papers.flatMap(paper => (paper.evidenceClaims ?? []).map(claim => ({
      id: paper.id + ':' + claim.id, label: paper.title + ' · ' + claim.claimText,
    })))),
    group('notes', 'Notebook notes', (project.notebookNotes ?? []).map(note => ({ id: note.id, label: note.text }))),
  ].filter(item => item.entries.length);
}

export function ManuscriptMaterials({ groups, selection, onChange }: {
  groups: Group[]; selection?: Selection; onChange: (value: Selection) => void;
}) {
  const [filter, setFilter] = useState('');
  if (!groups.length) return null;
  const current = selection ?? { papers: [], evidence: [], notes: [] };
  const query = filter.trim().toLowerCase();
  return <details className="manuscript-materials">
    <summary>Choose papers, evidence and notes</summary>
    <p className="muted">Selections stay in your Writing Mentor. You choose what to cite or add to the draft.</p>
    <label className="field"><span>Filter writing materials</span><input value={filter} onChange={event => setFilter(event.target.value)} /></label>
    {groups.map(({ key, title, entries }) => {
      const matches = entries.filter(item => item.label.toLowerCase().includes(query));
      return <fieldset key={key}><legend>{title} · {current[key].filter(id => entries.some(item => item.id === id)).length} selected</legend>
        {matches.slice(0, 12).map(({ id, label }) => <label className="preference-check" key={id}>
          <input type="checkbox" checked={current[key].includes(id)} disabled={!current[key].includes(id) && current[key].length >= manuscriptMaterialLimit} onChange={event => onChange({
            ...current, [key]: event.target.checked ? [...current[key], id] : current[key].filter(value => value !== id),
          })} />{label.slice(0, 240)}
        </label>)}
        {!matches.length && <p className="muted">No matching items.</p>}
        {matches.length > 12 && <p className="muted">Filter to find more items.</p>}
      </fieldset>;
    })}
  </details>;
}
