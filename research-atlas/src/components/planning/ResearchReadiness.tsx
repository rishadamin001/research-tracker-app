import {useStudyLabels} from '@/components/guided/studyLabels';
import { researchPassport, researchPassportMarkdown, researchReadiness } from '@/lib/research-readiness';
import type { Project, Stage } from '@/lib/model';
import { download } from '@/lib/storage';

export function ResearchReadiness({ project, onNavigate }: { project: Project; onNavigate: (stage: Stage) => void }) {
  const studyLabel=useStudyLabels();
  const prompts = researchReadiness(project);
  const [next, ...remaining] = prompts;
  return <section className="panel" aria-label={studyLabel("Research readiness review")}>
    <h2>{studyLabel("Research readiness review")}</h2>
    <p role="status">{prompts.length ? `${prompts.length} prompts to review. You can continue working in any section.` : 'The configured records are present. Independent academic and venue review are still needed.'}</p>
    {next && <><p><strong>Next check · {next.title}</strong></p><button type="button" className="button" onClick={() => onNavigate(next.area)}>{studyLabel("Open next research task")}</button>
      {remaining.length > 0 && <ul>{remaining.slice(0,2).map(item => <li key={item.id}><button type="button" className="text-button" onClick={() => onNavigate(item.area)}>{item.title}</button></li>)}</ul>}</>}
    <details><summary>{studyLabel("Review project records")}</summary><ul className="decision-log">{prompts.map(prompt => <li key={prompt.id}><strong>{prompt.title}</strong><p>{prompt.detail}</p><button type="button" className="text-button" onClick={() => onNavigate(prompt.area)}>{studyLabel("Open")} {prompt.area === 'extract' ? 'Evidence Desk' : prompt.area}</button></li>)}</ul></details>
    <details><summary>{studyLabel("What readiness means")}</summary><p>Readiness checks cover recorded information. Scientific quality, ethics approval, novelty and acceptance require independent review.</p></details>
    <details><summary>{studyLabel("Export Research Passport")}</summary><p>Take a human-readable record of question versions, actual searches, criteria, source locations, methods, uncertainty and decisions to a supervisor. It may contain private notes and unpublished work. Review the file before sharing.</p><p>A passport is a review document, not a restore backup. Download a portable project backup from My projects for recovery.</p><div className="button-row"><button type="button" className="button secondary" onClick={() => download('research-passport.md', researchPassportMarkdown(project), 'text/markdown;charset=utf-8')}>{studyLabel("Export passport Markdown")}</button><button type="button" className="button secondary" onClick={() => download('research-passport.json', JSON.stringify(researchPassport(project), null, 2), 'application/json')}>{studyLabel("Export passport JSON")}</button></div></details>
  </section>;
}
