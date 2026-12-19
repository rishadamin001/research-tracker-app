import {useStudyLabels} from '@/components/guided/studyLabels';
import { useState } from 'react';
import type { Project } from '@/lib/model';
import { duplicatePairs, resolveDuplicate, undoDuplicate, type DuplicatePair } from '@/lib/duplicates';
import { DuplicatePaperRecord } from './DuplicatePaperRecord';

export function DuplicateReview({ project, update, disabled = false }: { project: Project; update: (patch: Partial<Project>) => void; disabled?: boolean }) {
  const studyLabel=useStudyLabels();
  const [message, setMessage] = useState('');
  const pairs = duplicatePairs(project);
  const history = project.duplicateReviews ?? [];
  function resolve(pair: DuplicatePair, action: 'a' | 'b' | 'both' | 'merge') {
    if (disabled) return;
    try { update(resolveDuplicate(project, pair, action)); setMessage(action === 'both' ? 'Both records kept. This pair is marked reviewed.' : 'Duplicate review recorded. The removed record is archived in this project and can be restored.'); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Could not resolve this pair.'); }
  }
  return <section className="panel duplicate-review" aria-label="Duplicate review"><h2>{studyLabel("Review duplicate references")}</h2><p>Exact DOI matches and possible title, year, and author matches appear here. Nothing is combined automatically. Merging preserves both records in the review history; conflicting decisions become Maybe.</p>
    <p role="status">{message || `${pairs.length}${pairs.length === 50 ? '+' : ''} candidate pairs · ${history.length} recorded reviews`}</p>
    {disabled && <p>Save or cancel the evidence claim before changing source records.</p>}
    {!pairs.length && <p>No unreviewed duplicate candidates in this project.</p>}
    {pairs.map(pair => <details key={`${pair.a.id}|${pair.b.id}`}><summary>{pair.kind}: {pair.a.title}</summary><p>{pair.reason}</p><div className="duplicate-pair"><DuplicatePaperRecord paper={pair.a} label="A" /><DuplicatePaperRecord paper={pair.b} label="B" /></div><div className="button-row"><button disabled={disabled} className="button secondary" onClick={() => resolve(pair, 'a')}>{studyLabel("Keep A")}</button><button disabled={disabled} className="button secondary" onClick={() => resolve(pair, 'b')}>{studyLabel("Keep B")}</button><button disabled={disabled} className="button secondary" onClick={() => resolve(pair, 'both')}>{studyLabel("Keep both")}</button><button disabled={disabled} className="button" onClick={() => resolve(pair, 'merge')}>{studyLabel("Merge into A")}</button></div><p className="muted">Keep A/B archives the other record. Merge combines notes and histories while keeping A’s bibliographic metadata. Compare conflicting metadata before choosing.</p></details>)}
    {history.length > 0 && <details><summary>Duplicate review history ({history.length})</summary><p>Undo restores an archived record. If the kept record was edited after merging, those newer edits stay in place.</p><ol>{[...history].reverse().map(entry => <li key={entry.id}><p>{new Date(entry.at).toLocaleString()} · {entry.action === 'merge' ? 'Merged' : entry.action === 'both' ? 'Kept both' : `Kept ${entry.action.toUpperCase()}`} · {entry.sourceA} / {entry.sourceB}</p>{entry.undoneAt ? <span>{studyLabel("Undone")}</span> : <button disabled={disabled} className="button secondary" onClick={() => { if (disabled) return; try { update(undoDuplicate(project, entry.id)); setMessage('Duplicate review undone.'); } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not restore the record.'); } }}>{studyLabel("Undo review")}</button>}</li>)}</ol></details>}
  </section>;
}
