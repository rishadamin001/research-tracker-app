'use client';
import {useStudyLabels} from '@/components/guided/studyLabels';

import { Download } from 'lucide-react';
import { matrixCsv } from '@/lib/model';
import { orderPapers, paperOrderLabels } from '@/lib/ranking';
import { download } from '@/lib/storage';
import { EvidenceClaims, evidenceLedgerCsv } from './EvidenceLedger';
import { decisionLabels, findingSummary } from '@/lib/evidence-ledger';
import { OrderSelect, PaperImpact, PublicationIdentity, usePaperOrder } from '@/components/shared/publication/RankingControls';
import type { EvidenceWorkspaceProps } from './evidence-workspace-types';
import { GapExplorer } from './GapExplorer';
import { EvidencePaperPanel } from './EvidencePaperPanel';
import { PaperPublished } from '@/components/discovery/PaperPublished';
import { DiscoverySourceLinks } from '@/components/discovery/DiscoverySourceLinks';

const extractionFields = [
  { key: 'researchProblem', label: 'Research problem', hint: 'What question or problem is this study trying to solve?' },
  { key: 'methods', label: 'Methods and sample', hint: 'Record the design, sample, and analysis used.' },
  { key: 'dataset', label: 'Dataset or evidence', hint: 'Name the source, population or setting, and the period covered.' },
  { key: 'finding', label: 'Extracted finding', hint: 'Summarize what the authors reported in your own words.' },
  { key: 'limitations', label: 'Limitations', hint: 'Record weaknesses or limits the authors identify.' },
  { key: 'locator', label: 'Evidence level and page / section', hint: 'For example, full text, page 8, Table 2.' },
  { key: 'notes', label: 'Your notes', hint: 'Keep your interpretation separate from the authors’ finding.' },
] as const;

export function ExtractEvidence({ project, update, onNote, interfaceMode }: Pick<EvidenceWorkspaceProps, 'project' | 'update' | 'onNote' | 'interfaceMode'>) {
  const studyLabel=useStudyLabels();
  const [order, setOrder] = usePaperOrder();
  const ordered = orderPapers(project.papers, order);
  const active = ordered.filter(paper => paper.decision !== 'exclude');

  return (
    <>
      <section className="panel">
        <div className="section-heading">
          <h2>{studyLabel("Evidence matrix")}</h2>
          <div className="button-row">
            <button type="button" className="button secondary" disabled={!project.papers.length} onClick={() => download('literature-matrix.csv', matrixCsv({ ...project, papers: ordered }), 'text/csv;charset=utf-8')}>
              <Download size={16} aria-hidden="true" /> Export CSV
            </button>
            {ordered.some(paper => paper.evidenceClaims?.length) && <button type="button" className="button secondary" onClick={() => download('evidence-ledger.csv', evidenceLedgerCsv({ ...project, papers: ordered }), 'text/csv;charset=utf-8')}>{studyLabel("Export evidence claims")}</button>}
          </div>
        </div>
        <details>
          <summary>{studyLabel("How to extract comparable evidence")}</summary>
          <p>Compare papers that ask similar questions. Look for patterns across methods and datasets, and note disagreements or gaps. Record the page or section you checked, or indicate if you only read the abstract.</p>
        </details>
        {project.papers.length > 0 && <OrderSelect label="Sort evidence" labels={paperOrderLabels} order={order} onChange={setOrder} />}
        <p className="muted">The matrix displays included, maybe and unreviewed sources. The export includes every saved record and its screening decision.</p>
        {active.length === 0 ? <p>{studyLabel("Save or include a source to populate the matrix.")}</p> : (
          <div className="desk-comparison" role="region" aria-label="Evidence comparison table" tabIndex={0}>
            <table>
              <caption>Compare {active.length} sources</caption>
              <thead><tr><th scope="col">{studyLabel("Source")}</th><th scope="col">{studyLabel("Problem")}</th><th scope="col">{studyLabel("Methods")}</th><th scope="col">{studyLabel("Dataset")}</th><th scope="col">{studyLabel("Finding")}</th><th scope="col">{studyLabel("Limitations")}</th><th scope="col">{studyLabel("Locator")}</th></tr></thead>
              <tbody>
                {active.map(paper => {
                  const finding = findingSummary(paper);
                  return <tr key={paper.id}>
                    <th scope="row">{paper.title}<br /><small>{decisionLabels[paper.decision]}</small></th>
                    <td>{paper.researchProblem || '—'}</td>
                    <td>{paper.methods || '—'}</td>
                    <td>{paper.dataset || '—'}</td>
                    <td>{finding.text || '—'}</td>
                    <td>{paper.limitations || '—'}</td>
                    <td>{finding.locator || '—'}</td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {active.map(paper => (
        <EvidencePaperPanel key={paper.id} title={`Edit notes for ${paper.title}`} detail={<><PaperPublished paper={paper} /> · {decisionLabels[paper.decision]}</>}>
          {onNote && <button type="button" className="button secondary small" onClick={() => onNote(paper.id)}>{studyLabel("Add my note")}</button>}
            <PublicationIdentity title={paper.journal} publisher={paper.publisher} type={paper.venueType} />
            <PaperImpact paper={paper} />
            <DiscoverySourceLinks paper={paper} />
            {extractionFields.map(({ key, label, hint }) => (
              <label className="field" key={key}>
                <span>{label}</span>
                <textarea
                  rows={3}
                  maxLength={20000}
                  value={paper[key] ?? ''}
                  placeholder={hint}
                  onChange={event => update({ papers: project.papers.map(item => item.id === paper.id ? { ...item, [key]: event.target.value } : item) })}
                />
              </label>
            ))}
            <EvidenceClaims paper={paper} onChange={evidenceClaims => update({ papers: project.papers.map(item => item.id === paper.id ? { ...item, evidenceClaims } : item) })} />
        </EvidencePaperPanel>
      ))}
      <GapExplorer project={project} update={update} guided={interfaceMode !== 'expert'} expanded />
    </>
  );
}
