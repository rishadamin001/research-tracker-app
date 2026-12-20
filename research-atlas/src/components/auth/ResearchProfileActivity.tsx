import {useGuided} from '../guided/context';
import {banglaLesson} from '../guided/AcademyBn';
import {useStudyLabels} from '@/components/guided/studyLabels';
import { ArrowRight, BookOpen, ClipboardCheck, FolderOpen, LibraryBig, Quote, Search } from 'lucide-react';
import type { Project } from '@/lib/model';
import { practiceLessons } from '@/lib/practice-lessons';
import { lessonMastered, readProgress } from '@/components/learning/practiceLessonProgress';
import { readRecentProjects } from './profileData';

export function ResearchProfileActivity({ projects, ready, experience, interest, continueProject, openProjects, openLesson, search }: {
  projects: Project[];
  ready: boolean;
  experience?: string;
  interest?: string;
  continueProject: (project: Project) => void;
  openProjects: () => void;
  openLesson: (lessonId: string) => void;
  search: (interest: string) => void;
}) {
  const studyLabel=useStudyLabels();
  const {bn}=useGuided();
  const papers = projects.flatMap(project => project.papers);
  const progress = readProgress();
  const complete = practiceLessons.filter(lesson => lessonMastered(lesson, progress[lesson.id]));
  const priority = experience === 'Experienced' ? 'writing' : experience === 'Some experience' ? 'methods' : 'question';
  const sequence = [...practiceLessons].sort((a, b) => Number(b.id === priority) - Number(a.id === priority));
  const lesson = sequence.find(item => !lessonMastered(item, progress[item.id])) ?? sequence[0];
  const recent = readRecentProjects().flatMap(id => projects.find(project => project.id === id) ?? []);
  const stats = [
    { label: 'Projects', value: projects.length, icon: FolderOpen },
    { label: 'Saved papers', value: papers.length, icon: LibraryBig },
    { label: 'Screened papers', value: papers.filter(paper => paper.decision !== 'unreviewed').length, icon: ClipboardCheck },
    { label: 'Evidence claims', value: papers.reduce((total, paper) => total + (paper.evidenceClaims?.length ?? 0), 0), icon: Quote },
  ] as const;
  return <>
    <section className="panel atlas-profile-activity">
      <div className="atlas-profile-section-heading"><h2>{studyLabel("Research on this device")}</h2><span className="tag">{studyLabel("Device only")}</span></div>
      {!ready ? <p role="status">{studyLabel("Opening local workspace…")}</p> : <>
        <dl className="atlas-profile-stats">{stats.map(({ label, value, icon: Icon }) => <div key={label}>
          <dt><Icon size={16} aria-hidden="true" />{studyLabel(label)}</dt><dd>{value}</dd></div>)}</dl>
        <h3>{studyLabel("Recently opened projects")}</h3>
        {recent.length ? <ul className="atlas-profile-projects">{recent.map(project => <li key={project.id}>
          <strong>{project.title}</strong><button className="text-button" aria-label={studyLabel('Continue research')+': ' + project.title}
            onClick={() => continueProject(project)}>{studyLabel("Continue research")} <ArrowRight size={15} /></button>
        </li>)}</ul> : <button className="text-button" onClick={openProjects}>{studyLabel("Open My Projects")} <ArrowRight size={15} /></button>}
      </>}
      <h3>{studyLabel("Learning progress")}</h3>
      <label className="atlas-profile-progress"><span>{bn?<>এই ডিভাইসে {practiceLessons.length}টির মধ্যে {complete.length}টি দক্ষতার অনুশীলন শেষ করেছেন</>:<>{complete.length} of {practiceLessons.length} skills demonstrated on this device</>}</span>
        <progress value={complete.length} max={practiceLessons.length} /></label>
    </section>
    <section className="panel">
      <h2>{studyLabel("Suggested next steps")}</h2>
      <div className="button-row atlas-profile-suggestions">
        <button className="button secondary" onClick={() => openLesson(lesson.id)}><BookOpen size={16} /> {studyLabel('Practice')}: {bn?banglaLesson(lesson).title:lesson.title}</button>
        <button className="button secondary" onClick={() => search(interest ?? '')}><Search size={16} />{interest ? studyLabel('Find papers on')+' ' + interest : studyLabel('Explore papers')}</button>
      </div>
    </section>
  </>;
}
