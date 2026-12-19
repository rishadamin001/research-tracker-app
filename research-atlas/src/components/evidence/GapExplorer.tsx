import {useStudyLabels} from '@/components/guided/studyLabels';
import { useState } from 'react';
import { ChoiceCards } from '@/components/shared/ChoiceCards';
import { canSupportGap, evidenceLevelLabels } from '@/lib/evidence-ledger';
import type { Project } from '@/lib/model';
import { GapEvidence } from './GapEvidence';
import '@/components/planning/guided-draft.css';

const categories = ['Population not adequately studied', 'Limited geographic coverage', 'Older or incomplete evidence',
  'Different research methods', 'Conflicting findings', 'Missing measurements', 'Unanswered questions', 'Not sure yet'];
const states: Array<[Project['gapStatus'], string]> = [
  ['idea', 'Provisional idea'], ['search underway', 'Search underway'], ['evidence-supported candidate', 'Evidence-supported candidate'],
  ['human-reviewed candidate', 'Human-reviewed candidate'], ['contradicted', 'Contradicted by evidence'], ['needs-update', 'Needs review'],
];
type Role = 'supports' | 'challenges' | 'none';

function claimKey(paperId: string, claimId: string) { return JSON.stringify([paperId, claimId]); }

export function GapExplorer({ project, update, guided = true, expanded = false }: {
  project: Project; update: (patch: Partial<Project>) => void; guided?: boolean; expanded?: boolean;
}) {
  const studyLabel=useStudyLabels();
  const [category, choose] = useState('');
  const [draftRoles, setRoles] = useState<Record<string, Role>>({});
  const [customDraft, setCustomDraft] = useState<string>();
  const [count, setCount] = useState(12);
  const [review, setReview] = useState<Project['gapStatus']>();
  const [confirmReview, setConfirmReview] = useState(false);
  const seen = new Set<string>();
  const duplicate = new Set<string>();
  const verified = project.papers.flatMap(paper => (paper.evidenceClaims ?? []).flatMap(claim => {
    const key = claimKey(paper.id, claim.id);
    if (seen.has(key)) duplicate.add(key);
    seen.add(key);
    return paper.decision !== 'exclude' && claim.reviewStatus === 'reviewed' && claim.evidenceLevel !== 'metadata'
      ? [{ paper, claim, key }] : [];
  })).filter(({ key }) => !duplicate.has(key));
  const eligibleKeys = new Set(verified.map(({ key }) => key));
  const roleOf = ({ claim, key }: typeof verified[number]) => draftRoles[key] ?? claim.gapRole;
  const linked = (role: Role) => verified.filter(entry => roleOf(entry) === role);
  const evidenceText = (role: Role) => {
    const links = linked(role);
    return links.length ? links.map(({ claim, paper }) => `- ${claim.claimText.slice(0,300)}${claim.claimText.length > 300 ? '…' : ''} (${paper.title}, ${claim.locator})`).join('\n')
      : '[No reviewed evidence linked]';
  };
  const template = category ? `Possible gap to investigate: ${category}.\n\nSupporting evidence\n${evidenceText('supports')}\n\nChallenging evidence\n${evidenceText('challenges')}\n\nUnresolved: [What still needs checking in the literature?]`.slice(0,20000) : '';
  const draft = customDraft ?? template;
  const hasNewRoles = Object.keys(draftRoles).some(key => eligibleKeys.has(key));
  const supported = canSupportGap(project);
  const desiredState = review ?? project.gapStatus;
  const supportRequired = desiredState === 'evidence-supported candidate' || desiredState === 'human-reviewed candidate';

  function saveDraft() {
    if ((!draft.trim() && !hasNewRoles) || !verified.length) return;
    if (draft.trim() && project.gap.trim() && draft !== project.gap && !window.confirm('Replace the recorded gap statement with this draft?')) return;
    const papers = hasNewRoles ? project.papers.map(paper => ({ ...paper, evidenceClaims: paper.evidenceClaims?.map(claim => {
      const key = claimKey(paper.id, claim.id);
      return eligibleKeys.has(key) && draftRoles[key] ? { ...claim, gapRole: draftRoles[key] } : claim;
    }) })) : project.papers;
    update({ gap: draft.trim() ? draft : project.gap, papers,
      ...(project.gapStatus === 'human-reviewed candidate' || project.gapStatus === 'evidence-supported candidate' ? { gapStatus: 'needs-update' } : {}) });
    setRoles({}); setCustomDraft(undefined); choose(''); setReview(undefined); setConfirmReview(false);
  }

  const notes = <>
    <label className="field"><span>Candidate gap and supporting / conflicting evidence</span><textarea rows={4} maxLength={20000} value={project.gap}
      onChange={event => update({ gap: event.target.value })} /></label>
    <label className="field"><span>{studyLabel("What has not been searched?")}</span><textarea rows={3} maxLength={20000} value={project.gapSearchLimits}
      onChange={event => update({ gapSearchLimits: event.target.value })} /></label>
  </>;
  return <details className="panel gap-explorer" open={expanded || undefined}>
    <summary>{studyLabel("Research Gap Explorer")}</summary>
    <p>A possible gap is a question to check against the literature. An unsuccessful search does not establish novelty.</p>
    {!verified.length ? <div className="guided-draft"><p>There are no reviewed findings from eligible sources to examine yet.</p>
      <a href="#discover">{studyLabel("Find papers")}</a><a href="#screen">{studyLabel("Examine saved sources")}</a></div> :
      guided && <div className="guided-draft">
        <h3>{studyLabel("Examine available evidence")}</h3>
        <p>{verified.length} reviewed {verified.length === 1 ? 'claim' : 'claims'} from saved sources.</p>
        {!category && <details><summary>{studyLabel("Inspect the reviewed claims")}</summary><ul className="guided-records">
          {verified.slice(0,count).map(({ key, paper, claim }) => <li key={key}>
            <strong>{paper.title}</strong><p>{claim.claimText}</p><small>{evidenceLevelLabels[claim.evidenceLevel]} · {claim.locator}</small>
          </li>)}
        </ul>{count < verified.length && <button type="button" className="text-button" onClick={() => setCount(count+12)}>{studyLabel("Show more claims")}</button>}</details>}
        <ChoiceCards label="What possible limitation will you investigate?" options={categories.map(value => ({ value, label:value }))}
          selected={[category]} onChoose={choose} />
        {category && <><h3>{studyLabel("Connect evidence to the observation")}</h3><div className="atlas-choice-grid">
          {verified.slice(0,count).map(entry => <article className="panel" key={entry.key}>
            <strong>{entry.paper.title}</strong><p>{entry.claim.claimText}</p>
            <small>{evidenceLevelLabels[entry.claim.evidenceLevel]} · {entry.claim.locator}</small>
            <label className="field"><span>{studyLabel("Evidence role")}</span><select aria-label={`Evidence role for ${entry.claim.claimText.slice(0,100)}`}
              value={roleOf(entry)} onChange={event => setRoles({ ...draftRoles, [entry.key]: event.target.value as Role })}>
              <option value="none">{studyLabel("Unlinked")}</option><option value="supports">{studyLabel("Supports the observation")}</option><option value="challenges">{studyLabel("Challenges the observation")}</option>
            </select></label>
          </article>)}
        </div>
        {count < verified.length && <button type="button" className="button secondary" onClick={() => setCount(count+12)}>{studyLabel("Show more reviewed evidence")}</button>}
        <h3>{studyLabel("Provisional statement")}</h3><p className="guided-preview">{draft}</p>
        <details><summary>{studyLabel("Adjust wording or describe uncertainty")}</summary><label className="field"><span>{studyLabel("Provisional gap statement")}</span><textarea rows={5} maxLength={20000} value={draft}
          onChange={event => setCustomDraft(event.target.value)} /></label></details>
        <button type="button" className="button secondary" disabled={!draft.trim()} onClick={saveDraft}>{studyLabel("Save provisional gap")}</button></>}
      </div>}
    {project.gap && <p className="guided-preview">{project.gap}</p>}
    {project.papers.some(paper => paper.evidenceClaims?.some(claim => claim.gapRole !== 'none')) && <GapEvidence papers={project.papers} />}
    {guided ? <details><summary>{project.gap || project.gapSearchLimits ? 'Edit recorded gap and search limits' : 'Record search limits or write manually'}</summary>{notes}</details> : notes}
    <details><summary>Review status · {states.find(([value]) => value === project.gapStatus)?.[1]}</summary>
      <label className="field"><span>{studyLabel("Review state")}</span><select aria-label={studyLabel("Review state")} value={desiredState} onChange={event => { setReview(event.target.value as Project['gapStatus']); setConfirmReview(false); }}>
        {states.map(([value,label]) => <option key={value} value={value}
          disabled={['evidence-supported candidate','human-reviewed candidate'].includes(value) && !supported}>{label}</option>)}
      </select></label>
      {supportRequired && <label><input type="checkbox" checked={confirmReview} onChange={event => setConfirmReview(event.target.checked)} /> I reviewed the linked evidence and search limitations.</label>}
      <button type="button" className="button secondary" disabled={desiredState === project.gapStatus || supportRequired && (!supported || !confirmReview)}
        onClick={() => { update({ gapStatus: desiredState }); setReview(undefined); setConfirmReview(false); }}>{studyLabel("Record review state")}</button>
      {!supported && <p>A support-based review requires a recorded statement and a linked reviewed supporting claim beyond metadata.</p>}
    </details>
  </details>;
}
