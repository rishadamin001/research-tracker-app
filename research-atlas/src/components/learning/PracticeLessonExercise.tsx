import { useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Lightbulb } from 'lucide-react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import type { PracticeLesson } from '@/lib/practice-lessons';
import type { PlannerTarget } from '@/lib/planner-guide';
import { lessonMastered, type LessonProgress } from './practiceLessonProgress';

const stages = ['Understand', 'Explore', 'Try', 'Feedback', 'Apply'] as const;
const day = 86_400_000;

export function PracticeLessonExercise({ lesson, progress, guided, review, onProgress, openSection, exit }: {
  lesson: PracticeLesson;
  progress: LessonProgress;
  guided: boolean;
  review: boolean;
  onProgress: (value: LessonProgress) => void;
  openSection?: (target: PlannerTarget) => void;
  exit: () => void;
}) {
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const stage = progress.stage ?? 0;
  const [checked, setChecked] = useState<number[]>(() => review ? [] :
    lesson.multiple ? progress.checkedChoices ?? [] : progress.checkedOption === undefined ? [] : [progress.checkedOption]);
  const [selected, setSelected] = useState<number[]>(checked);
  const [confirmExit, setConfirmExit] = useState(false);
  const correct = lesson.multiple?.correct ?? [lesson.correct];
  const isCorrect = checked.length === correct.length && correct.every(option => checked.includes(option));
  const sameAnswer = selected.length === checked.length && selected.every(option => checked.includes(option));
  const hasUncheckedSelection = selected.length > 0 && !sameAnswer;
  const feedback = checked.length ? lesson.multiple
    ? isCorrect ? lesson.multiple.success : lesson.multiple.retry
    : lesson.options[checked[0]]?.feedback : undefined;
  useLayoutEffect(() => { heading.current?.focus({ preventScroll: true }); }, [stage]);

  function move(next: number) {
    onProgress({ ...progress, stage: next });
  }

  function checkAnswer() {
    if (!selected.length) return;
    const passed = selected.length === correct.length && correct.every(option => selected.includes(option));
    setChecked(selected);
    onProgress({
      ...progress, stage: 3, mastered: passed || lessonMastered(lesson, progress),
      ...(lesson.multiple ? { checkedChoices: selected } : { checkedOption: selected[0] }),
      revisitAt: Date.now() + (passed ? 2 : 1) * day,
    });
  }

  function retry() {
    setChecked([]);
    setSelected([]);
    move(2);
  }

  return <article className="panel practice-exercise academy-player" aria-labelledby={id + '-title'}>
    <header className="academy-player-header">
      <h3 id={id + '-title'}>{lesson.title}</h3>
      <button type="button" className="text-button" aria-haspopup={hasUncheckedSelection ? 'dialog' : undefined}
        onClick={() => hasUncheckedSelection ? setConfirmExit(true) : exit()}>Exit lesson</button>
    </header>
    <ol className="academy-steps" aria-label="Lesson steps">
      {stages.map((name, index) => <li key={name} aria-current={index === stage ? 'step' : undefined}>{name}</li>)}
    </ol>
    <progress className="academy-progress" value={stage + 1} max={stages.length} aria-label="Lesson step progress" />
    <div className="academy-stage" key={stage}>
      <h4 tabIndex={-1} ref={heading}>{stages[stage]}</h4>
      {stage === 0 && <div className="practice-scenario"><strong>Key idea</strong><p>{lesson.takeaway}</p></div>}
      {stage === 1 && <>
        <div className="practice-scenario"><strong>{lesson.examples[0].discipline} example</strong><p>{lesson.examples[0].scenario}</p><p>{lesson.examples[0].reasoning}</p></div>
        <details className="planner-example"><summary>See a worked example</summary>
          {lesson.id === 'question' && <dl className="lesson-contrast">
            <div><dt>Broad interest</dt><dd>Sleep and student life</dd></div>
            <div><dt>Focused question</dt><dd>Among first-year commuters on one campus, how does reported sleep duration vary between class days and weekends?</dd></div>
          </dl>}
          {lesson.id === 'interpret' && <dl className="lesson-contrast">
            <div><dt>Source finding · fictional example</dt><dd>Six of twelve interviewees mentioned a late commute. Locator: Table 2.</dd></div>
            <div><dt>Personal interpretation</dt><dd>Evening transport may affect access to study space. Interview students on other routes to explore that possibility.</dd></div>
          </dl>}
          <div className="practice-examples">{lesson.examples.slice(1).map(example => <div key={example.discipline}>
            <h4>{example.discipline}</h4><p>{example.scenario}</p><p>{example.reasoning}</p>
          </div>)}</div>
        </details>
      </>}
      {stage === 2 && <>
        <fieldset className="practice-choices">
          <legend>{lesson.question}</legend>
          {lesson.multiple && <p>Choose all that apply.</p>}
          {lesson.options.map(({ answer }, index) => <label key={answer} className="practice-choice">
            <input type={lesson.multiple ? 'checkbox' : 'radio'} name={id} checked={selected.includes(index)}
              onChange={() => setSelected(lesson.multiple
                ? selected.includes(index) ? selected.filter(item => item !== index) : [...selected, index]
                : [index])} />
            <span>{answer}</span>
          </label>)}
        </fieldset>
        <details className="academy-hint"><summary><Lightbulb size={16} aria-hidden="true" /> Show hint</summary><p>{lesson.takeaway}</p></details>
      </>}
      {stage === 3 && <>
        <div role="status">{feedback
          ? <p className="practice-feedback"><strong>{isCorrect ? 'That fits the question.' : 'Reconsider this choice.'}</strong> {feedback}</p>
          : <p>Try the activity to get feedback.</p>}</div>
        {checked.length > 0 && <button className="button secondary" type="button" onClick={retry}>Practice again</button>}
        {progress.revisitAt !== undefined && <p className="practice-revisit">Revisit after {new Date(progress.revisitAt).toLocaleDateString()}.</p>}
      </>}
      {stage === 4 && <>
        <section className="practice-task" aria-labelledby={id + '-application'}>
          <h4 id={id + '-application'}>Practice in your project</h4><p>{lesson.application.task}</p>
          <details className="practice-self-check"><summary>Check your work</summary><p>{lesson.application.check}</p></details>
          {openSection && <button className="button secondary" type="button" onClick={() => openSection(lesson.application.target)}>
            {lesson.application.label}<ArrowRight size={16} aria-hidden="true" />
          </button>}
        </section>
        <label className="field practice-reflection"><span>Your explanation (optional)</span>
          {guided && <small id={id + '-reflection'}>{lesson.reflection}</small>}
          <textarea value={progress.reflection} onChange={event => onProgress({ ...progress, reflection: event.target.value })}
            aria-label="Your explanation (optional)" aria-describedby={guided ? id + '-reflection' : undefined} maxLength={1000} rows={3} />
        </label>
      </>}
      <details className="academy-more"><summary>Learn more</summary><p>{lesson.takeaway}</p><p>{lesson.examples[stage === 1 ? 1 : 0].reasoning}</p></details>
    </div>
    <div className="button-row academy-controls">
      <button type="button" className="button secondary" disabled={stage === 0} onClick={() => move(stage === 4 && !checked.length ? 2 : stage - 1)}>Back</button>
      {stage === 2 ? <>
        <button type="button" className="button" disabled={!selected.length} onClick={checkAnswer}>Check answer</button>
        <button type="button" className="text-button" onClick={() => { setSelected(checked); move(4); }}>Skip activity</button>
      </> : <button type="button" className="button" onClick={() => stage === 4 ? exit() : move(stage + 1)}>{stage === 4 ? 'Back to Academy' : 'Continue'}</button>}
    </div>
    {confirmExit && <AtlasDialog title="Exit this lesson?" onClose={() => setConfirmExit(false)}>
      <p>Your checked answers and reflections are saved. Your current unchecked selection will be cleared.</p>
      <div className="button-row"><button data-initial-focus type="button" className="button secondary" onClick={() => setConfirmExit(false)}>Keep learning</button>
        <button type="button" className="button" onClick={exit}>Leave lesson</button></div>
    </AtlasDialog>}
  </article>;
}
