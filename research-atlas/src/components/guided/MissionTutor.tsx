import {useState} from 'react';
import {ArrowRight, BookOpen, Lightbulb, ListChecks, Languages} from 'lucide-react';
import type {Stage} from '@/lib/model';
import type {Step} from '@/lib/mission';
import {practiceLessons,type PracticeLesson} from '@/lib/practice-lessons';
import {lessonForStage} from '../learning/lessonForStage';
import {lessonMastered, readProgress} from '../learning/practiceLessonProgress';
import {AtlasDialog} from '../shared/AtlasDialog';
import {banglaLesson} from './AcademyBn';
import {useGuided} from './context';
import {lessons, type Pair} from './MissionContent';
import {workedExample, type MissionExample} from './MissionExamples';

const tips:Partial<Record<Step,Pair>>={
  discipline:['Start with a subject from a class or a problem you have noticed.','পছন্দের কোনো কোর্স বা চোখে পড়া একটি সমস্যা থেকে শুরু করুন।'],
  experience:['Choose the description closest to your experience. All tools remain available.','আপনার অভিজ্ঞতার সঙ্গে যেটা বেশি মেলে সেটা বাছুন। সব সরঞ্জামই ব্যবহার করতে পারবেন।'],
  goal:['Finish the sentence “I want to learn why or how…”','বাক্যটি শেষ করুন। “আমি জানতে চাই কেন বা কীভাবে…”'],
  topic:['Choose one part of your interest that you can explore with the time you have.','আগ্রহের এমন একটি অংশ বাছুন যা হাতে থাকা সময়ে খতিয়ে দেখতে পারবেন।'],
  setting:['You can name a place, a collection of texts or a dataset. Leave it blank if you are unsure.','একটি স্থান, কিছু লেখা বা তথ্যের উৎস বাছতে পারেন। নিশ্চিত না হলে খালি রাখুন।'],
  topicRationale:['What can you access? Explain how that makes the project possible.','কোন তথ্য পেতে পারেন? তা দিয়ে কীভাবে কাজটি করা সম্ভব লিখুন।'],
  who:['Name a group, a set of tools, some texts or other material you can study.','একটি দল, কয়েকটি টুল, কিছু লেখা বা অন্য কোনো উপকরণ বেছে নিন।'],
  lens:['Choose the kind of answer you need. A comparison needs things you can compare. An experience needs people who can describe it.','কী ধরনের উত্তর চান ভাবুন। তুলনার জন্য মিলিয়ে দেখার মতো কিছু দরকার। অভিজ্ঞতা বুঝতে দরকার যাঁরা তা বলতে পারবেন।'],
  question:['Ask one thing. Can a reader tell what you want to learn and who or what you will study?','একটি প্রশ্ন করুন। পড়লে কি বোঝা যায় আপনি কী জানতে চান, কাকে বা কী নিয়ে কাজ করবেন?'],
  objectives:['What action will help answer your question? Start with a verb such as compare, measure or explain.','কোন কাজটি করলে প্রশ্নের উত্তর পাবেন? তুলনা করা, মাপা বা ব্যাখ্যা করার মতো কাজ দিয়ে শুরু করুন।'],
  source:['Use the title to judge the topic. Read the abstract to see what the authors actually studied.','শিরোনাম থেকে বিষয়টি বুঝুন। লেখকেরা আসলে কী নিয়ে গবেষণা করেছেন তা সারাংশে দেখুন।'],
  decision:['If the abstract leaves something important unclear, decide later and check the full paper.','সারাংশে দরকারি কিছু স্পষ্ট না হলে পরে সিদ্ধান্ত নিন। আগে পুরো লেখাটি দেখুন।'],
  finding:['Write only what the source reports. Keep your own explanation separate.','উৎসে কী ফল বলা হয়েছে শুধু তা লিখুন। নিজের ব্যাখ্যা আলাদা রাখুন।'],
  locator:['Give enough detail for another reader to find the same passage, table or figure.','অন্য কেউ যেন একই অংশ, সারণি বা চিত্র খুঁজে পান সেই তথ্য দিন।'],
  design:['Start with the evidence you need. Choose an approach that could give you that evidence.','কোন প্রমাণ দরকার ভাবুন। কোন পদ্ধতিতে সেই প্রমাণ পাওয়া সম্ভব বাছুন।'],
  ethics:['Check permissions, consent and privacy with your supervisor before collecting data.','তথ্য নেওয়ার আগে তত্ত্বাবধায়কের সঙ্গে অনুমতি, সম্মতি ও গোপনীয়তার নিয়ম যাচাই করুন।'],
  analysis:['Describe one comparison or pattern that would help answer your question.','প্রশ্নের উত্তর পেতে কী তুলনা করবেন বা কী ধরনের মিল খুঁজবেন লিখুন।'],
  dataPlan:['Name a secure place for the original files. Decide who can use a working copy.','মূল ফাইলের জন্য নিরাপদ জায়গা ঠিক করুন। কারা কপি নিয়ে কাজ করতে পারবেন লিখুন।'],
  analysisRecord:['Write only what you have already done. You can save the plan and come back later.','এ পর্যন্ত যা করেছেন শুধু তা লিখুন। পরিকল্পনা সংরক্ষণ করে পরে ফিরতে পারেন।'],
  review:['Choose a row to edit. Save to your project only when the wording is yours.','পরিবর্তনের জন্য একটি সারি বাছুন। নিজের ভাষায় লেখা হলে প্রকল্পে রাখুন।'],
  done:['Check what was saved. You can review this step or move to your next task.','কী রেখেছেন মিলিয়ে দেখুন। এই ধাপ আবার দেখতে বা পরের কাজে যেতে পারেন।'],
};

export function stagePractice(stage:Stage) {
  const lesson=practiceLessons.find(l=>l.id===lessonForStage[stage])!;
  const previous=readProgress()[lesson.id];
  const checked=previous?.checkedOption!==undefined||!!previous?.checkedChoices?.length;
  return {lesson,revisit:checked&&!lessonMastered(lesson,previous)};
}

// A short, optional rehearsal. Read prior Academy attempts but never replace them or grant XP.
function Rehearsal({lesson,bn}:{lesson:PracticeLesson;bn:boolean}){
  const [selected,setSelected]=useState<number[]>([]);
  const [checked,check]=useState(false);
  const answers=lesson.multiple?.correct??[lesson.correct];
  const fits=selected.length===answers.length&&answers.every(i=>selected.includes(i));
  const feedback=lesson.multiple?(fits?lesson.multiple.success:lesson.multiple.retry):lesson.options[selected[0]]?.feedback;
  return <div className="mp-rehearsal">
    <fieldset>
      <legend>{lesson.question}</legend>
      {lesson.multiple&&<small>{bn?'যেগুলো মেলে সব বাছুন।':'Select all that fit.'}</small>}
      {lesson.options.map(({answer},i)=><label key={i} className="mp-option">
        <input type={lesson.multiple?'checkbox':'radio'} name="mp-rehearsal" checked={selected.includes(i)}
          onChange={()=>{check(false);setSelected(!lesson.multiple?[i]:selected.includes(i)?selected.filter(item=>item!==i):[...selected,i]);}}/>
        <span>{answer}</span>
      </label>)}
    </fieldset>
    <button type="button" className="button secondary" disabled={!selected.length} onClick={()=>check(true)}>{bn?'উত্তর মিলিয়ে দেখুন':'Check answer'}</button>
    <div role="status">{checked&&<p className="mp-sample"><strong>{fits?(bn?'প্রশ্নের সঙ্গে মেলে।':'That fits.'):(bn?'আবার ভেবে দেখুন।':'Think it through.')}</strong> {feedback}</p>}</div>
  </div>;
}

function Example({stage,example,bn}:{stage:Stage;example?:MissionExample;bn:boolean}){
  const t=(pair:Pair)=>pair[bn?1:0];
  const question=stage==='question'||!!example&&(stage==='topic'||stage==='profile');
  const place=example?.location;
  return <div className="mp-sample">
    {example&&stage!=='writing'&&stage!=='publication'&&<small>{t(example.discipline)}</small>}
    <p><strong>{t(workedExample(example,stage))}</strong></p>
    {stage==='topic'&&example&&<p>{t(example.question)}</p>}
    {question&&<>
      <dl className="mp-breakdown">
        <dt>{place?(bn?'কারা?':'Who?'):(bn?'কাদের বা কী নিয়ে?':'Who or what?')}</dt>
        <dd>{t(place?.who??example?.focus??['university students','বিশ্ববিদ্যালয়ের শিক্ষার্থীরা'])}</dd>
        <dt>{bn?'কী বিষয়?':'Topic'}</dt>
        <dd>{t(example?.topic??['AI tools for coursework','কোর্সের কাজে এআই টুল'])}</dd>
        {place&&<><dt>{bn?'কোথায়?':'Where?'}</dt><dd>{t(place.where)}</dd></>}
      </dl>
      <p>{place?t(['This question is easier to study because it names who, what and where.','কারা, কী আর কোথায় তা স্পষ্ট বলে প্রশ্নটি নিয়ে গবেষণা করা সহজ।'])
        :t(['A clear focus helps you decide what evidence to look for.','কী নিয়ে গবেষণা করবেন তা স্পষ্ট হলে কী প্রমাণ খুঁজবেন তা ঠিক করা সহজ হয়।'])}</p>
    </>}
  </div>;
}

type Props={stage:Stage;step:Step;example?:MissionExample;practice:ReturnType<typeof stagePractice>;start:'hint'|'example';close:()=>void};
export function MissionTutor({stage,step,example,practice,start,close}:Props){
  const {bn:uiBn,help}=useGuided();
  const [bn,localize]=useState(uiBn||help);
  const [view,show]=useState<'hint'|'example'|'activity'>(start);
  const t=(pair:Pair)=>pair[bn?1:0];
  const lesson=bn?banglaLesson(practice.lesson):practice.lesson;
  const display=step==='objectives'?'methods':stage;
  const tip=step==='reason'?(stage==='question'
    ?['Explain what prompted the change. You can leave this blank.','কেন বদলাতে চাচ্ছেন লিখুন। চাইলে খালি রাখতে পারেন।'] as const
    :['Name what matched your question or what was missing.','প্রশ্নের সঙ্গে কী মিলেছে বা কী খুঁজে পাননি তা লিখুন।'] as const):tips[step];
  const choosing=['experience','lens','source','decision','design'].includes(step);
  const tabs=[
    ['hint',Lightbulb,choosing?'Help me choose':'Explain simply',choosing?'বাছতে সাহায্য করুন':'সহজ করে বলুন'],
    ['example',BookOpen,'Show an example','উদাহরণ দেখুন'],
    ['activity',ListChecks,practice.revisit?'Try again':'Try a short practice',practice.revisit?'আবার চেষ্টা করুন':'ছোট একটি অনুশীলন করুন'],
  ] as const;
  const direct=start==='example';
  const title=direct?(uiBn?'অনুশীলনের উদাহরণ':'Practice example'):(uiBn?'গবেষণার সহায়িকা':'Research Tutor');
  return <AtlasDialog sheet title={title} closeLabel={uiBn?'বন্ধ করুন':'Close'} onClose={close}>
    <div className="mp-tutor" lang={bn?'bn-BD':'en'}>
      <div className="mp-tutor-top"><strong>{t(lessons[stage].title)}</strong>
        <button type="button" className="text-button" lang={bn?'en':'bn-BD'} onClick={()=>localize(!bn)}><Languages size={17}/>{bn?'English':'বাংলা সাহায্য'}</button>
      </div>
      {!direct&&<div className="mp-options">
        {tabs.map(([id,Icon,en,b])=><button key={id} type="button" aria-pressed={view===id} className="mp-option" onClick={()=>show(id)}>
          <Icon size={17}/>{bn?b:en}
        </button>)}
      </div>}
      {view==='hint'&&<>
        <p>{t(tip??lessons[stage].concept)}</p>
        <details className="mp-reframe">
          <summary>{bn?'কেন দরকার':'Why it matters'}</summary>
          <div className="mp-sample">
            {tip&&<p>{t(lessons[stage].concept)}</p>}
            <strong>{lesson.takeaway}</strong><p>{lesson.application.check}</p>
          </div>
        </details>
      </>}
      {view==='example'&&<Example stage={display} example={example} bn={bn}/>}
      {!direct&&<div hidden={view!=='activity'}><Rehearsal lesson={lesson} bn={bn}/></div>}
      {view==='example'&&display==='question'&&step!=='review'
        ?<button className="button" type="button" onClick={close}>{bn?'নিজের প্রশ্ন তৈরি করুন':'Build my own question'}<ArrowRight size={17}/></button>
        :<button className="text-button" type="button" onClick={close}>{bn?'আমার কাজে ফিরুন':'Back to my work'}</button>}
    </div>
  </AtlasDialog>;
}
