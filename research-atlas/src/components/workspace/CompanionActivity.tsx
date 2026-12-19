import {useStudyLabels} from '@/components/guided/studyLabels';
import { BookOpen, Check, Search } from 'lucide-react';
import type { Project } from '@/lib/model';

export function CompanionActivity({ project, done, searching, onSearch, onReturn }: {
  project: Project; done: boolean; searching?: boolean; onSearch: () => void; onReturn: () => void;
}) {
  const studyLabel=useStudyLabels();
  const subject = project.question.trim() || project.topic.trim() || project.title;
  return <section className="panel companion-activity" aria-labelledby="companion-activity-title">
    <span className="eyebrow"><BookOpen size={16} aria-hidden="true" /> APPLIED ACADEMY</span>
    <h2 id="companion-activity-title">{studyLabel("Find one relevant paper")}</h2>
    <p className="companion-subject"><strong>{studyLabel("Project focus")}</strong> {subject}</p>
    <p role="status">{done ? <><Check size={16} aria-hidden="true" /> A new reference was saved to this project during the activity.</> : 'Pick two or three key ideas. Search for them, read an abstract and save one paper that could help answer your question.'}</p>
    <div className="button-row">
      {!done && !searching && <button type="button" className="button" onClick={onSearch}><Search size={16} aria-hidden="true" /> Open project search</button>}
      <button type="button" className="button secondary" onClick={onReturn}>{done ? 'Return to My Research' : 'Leave activity'}</button>
    </div>
  </section>;
}
