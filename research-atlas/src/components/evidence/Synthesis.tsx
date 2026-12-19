import {useStudyLabels} from '@/components/guided/studyLabels';
import { useState } from 'react';
import type { Project } from '@/lib/model';
import { findingSummary } from '@/lib/evidence-ledger';
import { ChoiceCards } from '@/components/shared/ChoiceCards';

const comparisons = ['They appear consistent', 'They appear different', 'They address different questions', 'I need to read more'];

export function Synthesis({ project, update, guided = true }: { project: Project; update: (patch: Partial<Project>) => void; guided?: boolean }) {
  const studyLabel=useStudyLabels();
  const [filter, search] = useState('');
  const [ids, select] = useState<string[]>([]);
  const [note, write] = useState('');
  const [assessment, assess] = useState('');
  const issues = project.contradictions ?? [];
  const papers = project.papers;
  const unique = new Map<string, number>();
  for (const p of papers) unique.set(p.id, (unique.get(p.id) ?? 0) + 1);
  const selectable = papers.filter(p => p.id && unique.get(p.id) === 1);
  const chosen = ids.flatMap(id => selectable.find(p => p.id === id) ?? []);
  const rows = papers.filter(p => ids.includes(p.id) || p.title.toLowerCase().includes(filter.toLowerCase()));
  const ready = chosen.length === 2;
  function choosePapers(next: string[]) {
    if (note.trim() && !window.confirm('Change the papers and clear the unsaved disagreement?')) return;
    select(next); write(''); assess('');
  }
  function record() {
    if (!note.trim() || issues.length >= 200 || !ready) return;
    update({ contradictions: [...issues, { id: crypto.randomUUID(), sources: ids, note, resolved: false }] });
    write(''); select([]); assess('');
  }
  return <details className="atlas-tools" open={selectable.length < 2 || undefined}><summary>Compare findings · {issues.filter(i => !i.resolved).length} open contradictions</summary>
    {selectable.length < 2 ? <div className="guided-draft"><h3>{studyLabel("Compare findings from your research")}</h3>
      <p>Save two distinct sources to compare their recorded findings.</p><a href="#discover">{studyLabel("Find papers")}</a><a href="#screen">{studyLabel("Review saved sources")}</a></div> : <>
      {guided && <div className="guided-draft">
        <h3>{studyLabel("Compare findings from your research")}</h3>
        <div className="two-col">{[0,1].map(index => <label className="field" key={index}><span>{index === 0 ? 'First paper' : 'Second paper'}</span>
          <select aria-label={index === 0 ? 'First paper' : 'Second paper'} value={ids[index] ?? ''} onChange={event => {
            const next = [ids[0] ?? '', ids[1] ?? ''];
            next[index] = event.target.value;
            choosePapers(next);
          }}><option value="">{studyLabel("Choose a saved paper")}</option>{selectable.filter(p => p.id !== ids[1-index]).map(p =>
            <option key={p.id} value={p.id}>{p.title} · {p.authors || 'Author unknown'} · {p.year ?? 'Year unknown'} · {p.evidenceClaims?.some(c => c.reviewStatus === 'reviewed' && c.claimType === 'finding') ? 'reviewed finding' : 'review needed'}</option>)}
          </select></label>)}</div>
        {ready && <><div className="atlas-choice-grid">{chosen.map(paper => {
          const finding = findingSummary(paper);
          const reviewed = paper.evidenceClaims?.some(claim => claim.claimType === 'finding' && claim.reviewStatus === 'reviewed');
          return <article className="panel" key={paper.id}><h4>{paper.title}</h4><p>{paper.authors || 'Author unknown'} · {paper.year ?? 'Year unknown'}</p>
            <p>{reviewed ? 'Reviewed finding' : 'Review needed'}</p><p>{finding.text || 'No finding recorded.'}</p>{finding.locator && <small>{finding.locator}</small>}</article>;
        })}</div>
        <ChoiceCards label="Do these findings agree?" options={comparisons.map(value => ({value,label:value}))} selected={[assessment]} onChoose={assess} />
        {assessment === comparisons[1] && <><p>Compare the populations, methods and questions before calling this a contradiction. Identify which recorded finding supports your observation.</p>
          <label className="field">{studyLabel("Describe the possible disagreement")}<textarea value={note} maxLength={2000} onChange={event => write(event.target.value)} /></label>
          <button type="button" className="button" disabled={!note.trim() || issues.length >= 200} onClick={record}>{studyLabel("Record possible contradiction")}</button></>}
        {assessment && assessment !== comparisons[1] && <p>{assessment}. You can keep reading or choose another pair.</p>}
        </>}
      </div>}
      <details open={!guided || undefined}><summary>{studyLabel("Advanced synthesis matrix")}</summary>
    <label className="field">{studyLabel("Filter studies")}<input value={filter} onChange={e => search(e.target.value)} /></label>
    <p>Select two studies with unique IDs to record conflicting findings. Selected studies stay visible.</p>
    <div className="tool-scroll" tabIndex={0} role="region" aria-label="Compare studies"><table>
      <thead><tr>{['Study','Method','Dataset','Findings & locators','Limitations'].map(h => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((p,i) => <tr key={i}><th scope="row"><label><input type="checkbox" checked={ids.includes(p.id)}
        disabled={!p.id || unique.get(p.id) !== 1 || (ready && !ids.includes(p.id))}
        onChange={e => choosePapers(e.target.checked ? [...ids.filter(Boolean),p.id] : ids.filter(id => id !== p.id))} />{p.title} ({p.year ?? 'n.d.'})</label></th>
        <td>{p.methods || '—'}</td><td>{p.dataset || '—'}</td><td>{p.finding} {p.locator}
        {p.evidenceClaims?.map(c => <p key={c.id}>{c.claimText} · {c.locator}</p>)}</td><td>{p.limitations || '—'}</td></tr>)}</tbody>
    </table></div>
    <label className="field">{studyLabel("Where do the findings disagree?")}<textarea value={note} maxLength={2000} onChange={e => write(e.target.value)} /></label>
    <button type="button" className="button" disabled={!note.trim() || issues.length >= 200 || !ready} onClick={record}>{studyLabel("Record contradiction")}</button>
      </details>
    </>}
    {issues.map(item => <article key={item.id}><strong>{item.sources.map(id => unique.get(id) === 1 ? papers.find(p => p.id === id)?.title : 'Source unavailable').join(' ↔ ')}</strong>
      <p>{item.note}</p><label><input type="checkbox" checked={item.resolved} onChange={() => update({contradictions: issues.map(i => i === item ? {...i,resolved:!i.resolved} : i)})} />{studyLabel("Resolved")}</label></article>)}
  </details>;
}
