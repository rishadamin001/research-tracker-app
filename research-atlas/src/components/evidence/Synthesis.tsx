import { useState } from 'react';
import type { Project } from '@/lib/model';

export function Synthesis({ project, update }: { project: Project; update: (patch: Partial<Project>) => void }) {
  const [filter, search] = useState('');
  const [ids, select] = useState<string[]>([]);
  const [note, write] = useState('');
  const issues = project.contradictions ?? [];
  const papers = project.papers;
  const unique = new Map<string, number>();
  for (const p of papers) unique.set(p.id, (unique.get(p.id) ?? 0) + 1);
  const rows = papers.filter(p => ids.includes(p.id) || p.title.toLowerCase().includes(filter.toLowerCase()));
  return <details className="atlas-tools"><summary>Synthesis matrix · {issues.filter(i => !i.resolved).length} open contradictions</summary>
    <label className="field">Filter studies<input value={filter} onChange={e => search(e.target.value)} /></label>
    <p>Select two studies with unique IDs to record conflicting findings. Selected studies stay visible.</p>
    <div className="tool-scroll" tabIndex={0} role="region" aria-label="Compare studies"><table>
      <thead><tr>{['Study','Method','Dataset','Findings & locators','Limitations'].map(h => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((p,i) => <tr key={i}><th scope="row"><label><input type="checkbox" checked={ids.includes(p.id)}
        disabled={!p.id || unique.get(p.id) !== 1 || (ids.length >= 2 && !ids.includes(p.id))}
        onChange={e => select(e.target.checked ? [...ids,p.id] : ids.filter(id => id !== p.id))} />{p.title} ({p.year ?? 'n.d.'})</label></th>
        <td>{p.methods || '—'}</td><td>{p.dataset || '—'}</td><td>{p.finding} {p.locator}
        {p.evidenceClaims?.map(c => <p key={c.id}>{c.claimText} · {c.locator}</p>)}</td><td>{p.limitations || '—'}</td></tr>)}</tbody>
    </table></div>
    <label className="field">Where do the findings disagree?<textarea value={note} maxLength={2000} onChange={e => write(e.target.value)} /></label>
    <button className="button" disabled={!note.trim() || issues.length >= 200 || ids.length !== 2 || ids.some(id => unique.get(id) !== 1)} onClick={() => {
      update({contradictions: [...issues,{id: crypto.randomUUID(), sources: ids, note, resolved:false}]}); write(''); select([]);
    }}>Record contradiction</button>
    {issues.map(item => <article key={item.id}><strong>{item.sources.map(id => unique.get(id) === 1 ? papers.find(p => p.id === id)?.title : 'Source unavailable').join(' ↔ ')}</strong>
      <p>{item.note}</p><label><input type="checkbox" checked={item.resolved} onChange={() => update({contradictions: issues.map(i => i === item ? {...i,resolved:!i.resolved} : i)})} />Resolved</label></article>)}
  </details>;
}
