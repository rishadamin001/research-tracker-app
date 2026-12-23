import {useStudyLabels} from '@/components/guided/studyLabels';
import { useGuided } from '../guided/context';
import { useRef, type RefObject } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { disciplines } from '@/lib/content';

type Props = {
  dialog: RefObject<HTMLDialogElement | null>;
  projectTitle: RefObject<HTMLInputElement | null>;
  title: string;
  discipline: string;
  goal: string;
  experience: string;
  onTitleChange: (value: string) => void;
  onDisciplineChange: (value: string) => void;
  onGoalChange: (value: string) => void;
  onExperienceChange: (value: string) => void;
  onSubmit: () => void;
  onClose: () => void;
};

export function NewProjectDialog({ dialog, projectTitle, title, discipline, goal, experience,
  onTitleChange, onDisciplineChange, onGoalChange, onExperienceChange, onSubmit, onClose }: Props) {
  const studyLabel=useStudyLabels();
  const {t,bn}=useGuided();
  const closeDialog = useRef<HTMLButtonElement>(null);
  const submitProject = useRef<HTMLButtonElement>(null);

  return <dialog ref={dialog} className="journey-dialog" aria-labelledby="project-dialog-title" onClose={onClose} onKeyDown={event => {
    if (event.key !== 'Tab') return;
    const boundary = event.shiftKey ? closeDialog.current : submitProject.current;
    if (event.target !== boundary) return;
    event.preventDefault();
    (event.shiftKey ? submitProject.current : closeDialog.current)?.focus();
  }}>
    <form onSubmit={event => { event.preventDefault(); onSubmit(); }}>
      <button ref={closeDialog} type="button" className="icon-button modal-close" onClick={() => dialog.current?.close()} aria-label={t("Close new project")}><X size={20} /></button>
      <h2 id="project-dialog-title">{t("Start a research project")}</h2><p>{t("You can rename the project as your question develops.")}</p>
      <label className="field"><span>{t("Working title")}</span><input ref={projectTitle} value={title} maxLength={200} onChange={event => onTitleChange(event.target.value)} placeholder={t("For example, student well-being and digital habits")} /></label>
      <details className="optional-project"><summary>{bn?'আরও তথ্য (ঐচ্ছিক)':'Optional details'}</summary>
      <label className="field"><span>{t("Broad discipline")}</span><select value={discipline} onChange={event => onDisciplineChange(event.target.value)}><option value="">{t("Choose later")}</option>{disciplines.map(item => <option key={item.name}>{item.name}</option>)}</select></label>
      <label className="field"><span>{t("What are you trying to understand?")}</span><input value={goal} onChange={event => onGoalChange(event.target.value)} maxLength={500} placeholder={t("A topic, experience, pattern, or problem — not sure is fine")} /></label>
      <label className="field"><span>{t("Your experience")}</span><select value={experience} onChange={event => onExperienceChange(event.target.value)}><option value="">{t("Choose later")}</option><option value="Beginner">{t("First research project")}</option><option value="Some experience">{t("Some experience")}</option><option value="Experienced">{t("Experienced researcher")}</option></select></label>
      </details>
      <button ref={submitProject} type="submit" className="button">{studyLabel("Create project")} <ArrowRight size={17} /></button>
    </form>
  </dialog>;
}
