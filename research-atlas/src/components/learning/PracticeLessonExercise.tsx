import { useGuided } from '../guided/context';
import { banglaLesson } from '../guided/AcademyBn';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Lightbulb } from 'lucide-react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import type { PracticeLesson } from '@/lib/practice-lessons';
import type { PlannerTarget } from '@/lib/planner-guide';
import { lessonMastered, type LessonProgress } from './practiceLessonProgress';

const englishStages = ['Understand', 'Explore', 'Try', 'Feedback', 'Apply'] as const;
const day = 86_400_000;

export function PracticeLessonExercise({ lesson: original, progress, guided, review, onProgress, openSection, exit }: {
  lesson: PracticeLesson;
  progress: LessonProgress;
  guided: boolean;
  review: boolean;
  onProgress: (value: LessonProgress) => void;
  openSection?: (target: PlannerTarget) => void;
  exit: () => void;
}) {
  const {bn,help,active}=useGuided();
  const lesson=bn ? banglaLesson(original) : original;
  const stages=bn ? ['বুঝুন','দেখুন','চেষ্টা','ফল','প্রয়োগ'] : englishStages;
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
  useLayoutEffect(() => { heading.current?.focus({ preventScroll: !active }); }, [stage,active]);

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
        onClick={() => hasUncheckedSelection ? setConfirmExit(true) : exit()}>{bn?'পাঠ থেকে বের হোন':'Exit lesson'}</button>
    </header>
    <ol className="academy-steps" aria-label={bn?'পাঠের ধাপ':'Lesson steps'}>
      {stages.map((name, index) => <li key={name} aria-current={index === stage ? 'step' : undefined}>{name}</li>)}
    </ol>
    <progress className="academy-progress" value={stage + 1} max={stages.length} aria-label={bn?'পাঠের অগ্রগতি':'Lesson step progress'} />
    <div className="academy-stage" key={stage}>
      <h4 tabIndex={-1} ref={heading}>{stages[stage]}</h4>
      {stage === 0 && <div className="practice-scenario"><strong>{bn?'মূল কথা':'Key idea'}</strong><p>{lesson.takeaway}</p></div>}
      {stage === 1 && <>
        <div className="practice-scenario"><strong>{bn?lesson.examples[0].discipline+' থেকে উদাহরণ':lesson.examples[0].discipline+' example'}</strong><p>{lesson.examples[0].scenario}</p><p>{lesson.examples[0].reasoning}</p></div>
        <details className="planner-example"><summary>{bn?'উদাহরণ দেখুন':'See a worked example'}</summary>
          {lesson.id === 'question' && <dl className="lesson-contrast">
            <div><dt>{bn?'আগ্রহের বিষয়':'Broad interest'}</dt><dd>{bn?'ঘুম ও শিক্ষাজীবন':'Sleep and student life'}</dd></div>
            <div><dt>{bn?'নির্দিষ্ট প্রশ্ন':'Focused question'}</dt><dd>{bn?'একটি ক্যাম্পাসে বাইরে থেকে আসা প্রথম বর্ষের শিক্ষার্থীদের মতে ক্লাসের দিন আর ছুটির দিনে তাঁদের ঘুমের সময় কতটা আলাদা?':'Among first-year commuters on one campus, how does reported sleep duration vary between class days and weekends?'}</dd></div>
          </dl>}
          {lesson.id === 'interpret' && <dl className="lesson-contrast">
            <div><dt>{bn?'গবেষণার ফল · কাল্পনিক উদাহরণ':'Source finding · fictional example'}</dt><dd>{bn?'১২ জনের মধ্যে ৬ জন যাতায়াতে দেরির কথা বলেছেন। দেখুন সারণি ২।':'Six of twelve interviewees mentioned a late commute. Locator: Table 2.'}</dd></div>
            <div><dt>{bn?'নিজের ব্যাখ্যা':'Personal interpretation'}</dt><dd>{bn?'সন্ধ্যার যানবাহনের ওপর পড়ার জায়গায় পৌঁছানো নির্ভর করতে পারে। অন্য পথে যাতায়াতকারী শিক্ষার্থীদের সাক্ষাৎকার নিয়ে যাচাই করুন।':'Evening transport may affect access to study space. Interview students on other routes to explore that possibility.'}</dd></div>
          </dl>}
          <div className="practice-examples">{lesson.examples.slice(1).map(example => <div key={example.discipline}>
            <h4>{example.discipline}</h4><p>{example.scenario}</p><p>{example.reasoning}</p>
          </div>)}</div>
        </details>
      </>}
      {stage === 2 && <>
        <fieldset className="practice-choices">
          <legend>{lesson.question}</legend>
          {lesson.multiple && <p>{bn?'যেগুলো প্রযোজ্য সব বাছুন।':'Choose all that apply.'}</p>}
          {lesson.options.map(({ answer }, index) => <label key={index} className="practice-choice">
            <input type={lesson.multiple ? 'checkbox' : 'radio'} name={id} checked={selected.includes(index)}
              onChange={() => setSelected(lesson.multiple
                ? selected.includes(index) ? selected.filter(item => item !== index) : [...selected, index]
                : [index])} />
            <span>{answer}</span>
          </label>)}
        </fieldset>
        <details className="academy-hint"><summary><Lightbulb size={16} aria-hidden="true" /> {bn?'ইঙ্গিত দেখুন':'Show hint'}</summary><p>{lesson.takeaway}</p></details>
      </>}
      {stage === 3 && <>
        <div role="status">{feedback
          ? <p className="practice-feedback"><strong>{bn ? isCorrect?'প্রশ্নের সঙ্গে মেলে।':'আবার ভেবে দেখুন।' : isCorrect ? 'That fits the question.' : 'Reconsider this choice.'}</strong> {feedback}</p>
          : <p>{bn?'মতামত পেতে অনুশীলনটি করুন।':'Try the activity to get feedback.'}</p>}</div>
        {checked.length > 0 && <button className="button secondary" type="button" onClick={retry}>{bn?'আবার চেষ্টা করুন':'Practice again'}</button>}
        {progress.revisitAt !== undefined && <p className="practice-revisit">{bn ? new Date(progress.revisitAt).toLocaleDateString('bn-BD')+' তারিখের পর আবার দেখুন।' : 'Revisit after '+new Date(progress.revisitAt).toLocaleDateString()+'.'}</p>}
      </>}
      {stage === 4 && <>
        <section className="practice-task" aria-labelledby={id + '-application'}>
          <h4 id={id + '-application'}>{bn?'নিজের প্রকল্পে ব্যবহার করুন':'Practice in your project'}</h4><p>{lesson.application.task}</p>
          <details className="practice-self-check"><summary>{bn?'কাজ মিলিয়ে দেখুন':'Check your work'}</summary><p>{lesson.application.check}</p></details>
          {openSection && <button className="button secondary" type="button" onClick={() => openSection(lesson.application.target)}>
            {lesson.application.label}<ArrowRight size={16} aria-hidden="true" />
          </button>}
        </section>
        <label className="field practice-reflection"><span>{bn?'আপনার ব্যাখ্যা (ঐচ্ছিক)':'Your explanation (optional)'}</span>
          {guided && <small id={id + '-reflection'}>{lesson.reflection}</small>}
          <textarea value={progress.reflection} onChange={event => onProgress({ ...progress, reflection: event.target.value })}
            aria-label={bn?'আপনার ব্যাখ্যা (ঐচ্ছিক)':'Your explanation (optional)'} aria-describedby={guided ? id + '-reflection' : undefined} maxLength={1000} rows={3} />
        </label>
      </>}
      {help && <details className="academy-hint" lang="bn-BD"><summary>বাংলা সাহায্য</summary><p>{banglaLesson(original).takeaway}</p><p>{banglaLesson(original).examples[0].reasoning}</p></details>}
      <details className="academy-more"><summary>{bn?'আরও জানুন':'Learn more'}</summary><p>{lesson.takeaway}</p><p>{lesson.examples[stage === 1 ? 1 : 0].reasoning}</p></details>
    </div>
    <div className="button-row academy-controls">
      <button type="button" className="button secondary" disabled={stage === 0} onClick={() => move(stage === 4 && !checked.length ? 2 : stage - 1)}>{bn?'পিছনে':'Back'}</button>
      {stage === 2 ? <>
        <button type="button" className="button" disabled={!selected.length} onClick={checkAnswer}>{bn?'উত্তর মিলিয়ে দেখুন':'Check answer'}</button>
        <button type="button" className="text-button" onClick={() => { setSelected(checked); move(4); }}>{bn?'অনুশীলন এড়িয়ে যান':'Skip activity'}</button>
      </> : <button type="button" className="button" onClick={() => stage === 4 ? exit() : move(stage + 1)}>{bn ? stage===4?'একাডেমিতে ফিরুন':'এগিয়ে চলুন' : stage === 4 ? 'Back to Academy' : 'Continue'}</button>}
    </div>
    {confirmExit && <AtlasDialog title={bn?'এই পাঠ থেকে বের হবেন?':'Exit this lesson?'} closeLabel={bn?'বন্ধ করুন':undefined} onClose={() => setConfirmExit(false)}>
      <p>{bn?'যাচাই করা উত্তর ও লেখা থাকবে। এখনও যাচাই করেননি এমন নির্বাচন মুছে যাবে।':'Your checked answers and reflections are saved. Your current unchecked selection will be cleared.'}</p>
      <div className="button-row"><button data-initial-focus type="button" className="button secondary" onClick={() => setConfirmExit(false)}>{bn?'শিখতে থাকুন':'Keep learning'}</button>
        <button type="button" className="button" onClick={exit}>{bn?'পাঠ থেকে বের হোন':'Leave lesson'}</button></div>
    </AtlasDialog>}
  </article>;
}
