import { useGuided } from '../guided/context';
import { publishingCopy } from './publish-copy';
import { useRef, useState } from 'react';
import { BookOpen, Compass, FolderOpen, Pencil } from 'lucide-react';
import { ChoiceCards, type AtlasOption } from '@/components/shared/ChoiceCards';
import { subjects, topicOptions } from '@/lib/idea-lab';
import { prepareJournalQuery } from '@/lib/journal-match';
import type { Project } from '@/lib/model';

export type MatchStart = 'project' | 'saved' | 'topic' | 'manual';
type Draft = NonNullable<Project['journalMatchDraft']>;
const paths: readonly AtlasOption<MatchStart>[] = [
  { value: 'project', label: 'My current project', icon: FolderOpen },
  { value: 'saved', label: 'My saved papers', icon: BookOpen },
  { value: 'topic', label: 'A topic I want to explore', icon: Compass },
  { value: 'manual', label: 'Enter details manually', icon: Pencil },
];
const angles = ['Overview', 'Methods', 'Applications', 'Barriers'] as const;

export function JournalMatchSetup({ project, start, draft, edit, busy, search }: {
  project?: Project; start?: MatchStart; draft: Draft; edit: (patch: Partial<Draft>) => void;
  busy: boolean; search: () => void;
}) {
  const {bn} = useGuided();
  const t = publishingCopy(bn);
  const [path, setPath] = useState<MatchStart | ''>(start ?? '');
  const [subject, setSubject] = useState('');
  const [area, setArea] = useState('');
  const [angle, setAngle] = useState('');
  const [paperSlots, setPaperSlots] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const papers = project?.papers ?? [];
  const projectTerms = project && (project.topic.trim() || project.domain.trim() || prepareJournalQuery(project.question, '', '') || project.discipline.trim());
  const paperTerms = prepareJournalQuery(paperSlots.map(slot => papers[Number(slot)]?.title).filter(Boolean).join(' '), '', '');
  const topicTerms = area && [area, angle === 'Overview' ? '' : angle].filter(Boolean).join(' ');
  const proposed = path === 'project' ? projectTerms : path === 'saved' ? paperTerms : path === 'topic' ? topicTerms : '';
  function fill(query: string) { edit({ query }); input.current?.focus(); }

  return <>
    <ChoiceCards label={t("What should we use to find journals?")} options={paths.map(item=>({...item,label:t(item.label)}))} selected={path ? [path] : []} onChoose={setPath} />
    {path === 'project' && <p>{projectTerms ? <>{t("From your project")} · <strong>{projectTerms}</strong></> : t('Choose a topic or enter terms manually to get started.')}</p>}
    {path === 'saved' && (papers.length ? <details open><summary>{t("Select saved paper titles")}</summary>
      <div className="journal-paper-picker">{papers.map((paper, index) => {
        const slot = String(index);
        return <label className="checkbox" key={slot}><input type="checkbox" checked={paperSlots.includes(slot)}
          onChange={event => setPaperSlots(event.target.checked ? [...paperSlots, slot] : paperSlots.filter(value => value !== slot))} />{paper.title || t('Untitled paper')}</label>;
      })}</div></details> : <p>{t("Save a paper to this project or start with a topic.")}</p>)}
    {path === 'topic' && <>
      <label className="field"><span>{t("Discipline")}</span><select aria-label={t("Discipline")} value={subject} onChange={event => { setSubject(event.target.value); setArea(''); setAngle(''); }}>
        <option value="">{t("Choose a discipline")}</option>{subjects.map(item => <option key={item.name} value={item.name}>{t(item.name)}</option>)}
      </select></label>
      {subject && <ChoiceCards label={t("Research area")} options={topicOptions(subject).map(value => ({ value, label: t(value) }))}
        selected={[area]} onChoose={value => { setArea(value); setAngle(''); }} />}
      {area && <ChoiceCards label={t("What would you like to read about?")} options={angles.map(value => ({ value, label: t(value) }))}
        selected={angle ? [angle] : []} onChoose={setAngle} />}
    </>}
    {path === 'manual' && <>
      <label className="field"><span>{t("Manuscript title")}</span><input value={draft.title} maxLength={300} onChange={event => edit({ title: event.target.value })} /></label>
      <label className="field"><span>{t("Draft abstract (optional)")}</span><textarea aria-label={t("Draft abstract (optional)")} value={draft.abstract} maxLength={5000} rows={4} onChange={event => edit({ abstract: event.target.value })} /></label>
      <label className="field"><span>{t("Keywords (optional)")}</span><input value={draft.keywords} maxLength={500} onChange={event => edit({ keywords: event.target.value })} /></label>
      <button type="button" className="button secondary" onClick={() => fill(prepareJournalQuery(draft.title, draft.abstract, draft.keywords))}>{t("Prepare search query")}</button>
    </>}
    {proposed && <div className="journal-suggested-query"><p>{t("Suggested terms")} · <strong>{proposed}</strong></p>
      <button type="button" className="button secondary" onClick={() => fill(proposed.slice(0,300))}>{t("Use suggested terms")}</button></div>}
    {(path === 'manual' || proposed || draft.query) && <form onSubmit={event => { event.preventDefault(); if (!busy && draft.query.trim().length >= 3) search(); }}>
      <label className="field"><span>{t("Query to send to OpenAlex")}</span><input ref={input} value={draft.query} maxLength={300} onChange={event => edit({ query: event.target.value })} /></label>
      <p className="muted">{t("Review the terms and remove private details before searching. Atlas sends this query to OpenAlex.")}</p>
      <button className="button" disabled={busy || draft.query.trim().length < 3}>{busy ? t('Finding related articles…') : t('Find candidate journals')}</button>
    </form>}
  </>;
}
