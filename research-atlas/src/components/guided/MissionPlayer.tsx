import {useState,useEffect,useRef,useLayoutEffect,useMemo} from 'react';
import {Compass,Map,ArrowRight,ArrowLeft,Check,BookOpen,Mic,ChartColumn,FlaskConical,Award,LibraryBig,GraduationCap,PenTool,MapPin,CircleHelp,Scale,ScanText,Monitor,MessagesSquare,Ellipsis,Palette,FolderOpen,CircleCheck,LoaderCircle,WifiOff,CircleAlert} from 'lucide-react';
import type {Project,Stage} from '@/lib/model';
import {chapters,recordMission,score} from '@/lib/quest';
import {roadmap,taskStatus,nextTask} from '@/lib/workflow';
import {practiceLessons} from '@/lib/practice-lessons';
import {lessonMastered,readProgress} from '@/components/learning/practiceLessonProgress';
import {screeningEventLimit} from '@/lib/evidence-ledger';
import {loadMission,saveMission,startMission,missionSteps,paperFor,readField,applyMission,type Field,type Mission,type Step} from '@/lib/mission';
import {AtlasDialog} from '../shared/AtlasDialog';
import type {View} from '../workspace/useAtlasNavigation';
import {lessons,practices,fieldLabels,type Pair} from './MissionContent';
import {exampleFor,workedExample,lenses,suggestedQuestion} from './MissionExamples';
import {MissionTutor,stagePractice} from './MissionTutor';
import {welcomeAreas,palettes} from './Welcome';
import {useGuided} from './context';
import './Mission.css';

type Props={
  project:Project; update:(patch:Partial<Project>)=>void; saved:boolean; go:(view:View,query?:string)=>void;
  saveState:string; conflict:boolean; onReview:()=>void; onRetry:()=>void;
  tools:()=>void;exit:()=>void;rewards:boolean;celebrate:boolean;
};
const regions:Pair[]=[['Choose what to study','বিষয় বাছুন'],['Find and understand papers','গবেষণাপত্র বুঝুন'],['Plan and do your research','পরিকল্পনা ও গবেষণা করুন'],['Share what you learned','ফল প্রকাশ করুন']];
const icons=[Compass,LibraryBig,FlaskConical,PenTool];
const experience:Pair[]=[['Beginner','এই প্রথম'],['Some experience','কিছু অভিজ্ঞতা আছে'],['Experienced','অভিজ্ঞ']];
const decision:Record<string,Pair>={include:['Keep','রাখুন'],maybe:['Decide later','পরে ঠিক করব'],exclude:['Leave out','বাদ দিন']};
const lensIcons=[MessagesSquare,Scale,ScanText,LibraryBig,Monitor,GraduationCap];
const methods=[
  [Mic,'Interviews','সাক্ষাৎকার','Explore experiences','অভিজ্ঞতা বুঝুন'],
  [ChartColumn,'Survey','জরিপ','Ask the same questions','সবাইকে একই প্রশ্ন করুন'],
  [FlaskConical,'Experiment','পরীক্ষা','Change one condition','একটি শর্ত বদলান'],
  [BookOpen,'Literature review','আগের গবেষণা পর্যালোচনা','Study published work','প্রকাশিত কাজ তুলনা করুন'],
  [Monitor,'Benchmark test','কার্যকারিতা পরীক্ষা','Use the same test cases','একই উদাহরণে পরীক্ষা করুন'],
  [ScanText,'Close reading','নিবিড় পাঠ','Interpret words in context','প্রসঙ্গ দেখে অর্থ বুঝুন'],
  [MessagesSquare,'Mixed methods','মিশ্র পদ্ধতি','Connect counts and accounts','সংখ্যা ও অভিজ্ঞতা মেলান'],
  [Scale,'Compare theories','তত্ত্বের তুলনা','Examine assumptions','অনুমানগুলো যাচাই করুন'],
] as const;

// Older drafts may point at the former introduction. Keep their answers and
// move straight to the first exercise, including tool steps that need a resume point.
function enterActivity(project:Project,mission:Mission):Mission{
  return mission.step==='learn'?{...mission,step:missionSteps(project,mission)[1]}:mission;
}

export function MissionPlayer({project:p,update,saved,saveState,conflict,onReview,onRetry,go,tools,exit,rewards,celebrate}:Props){
  const {prefs,bn,languageControl,change:preferences}=useGuided();
  const tr=(a:string,b:string)=>bn?b:a;
  const t=(pair:Pair)=>pair[bn?1:0];
  const num=(n:number)=>n.toLocaleString(bn?'bn-BD':'en');
  const [m,set]=useState(()=>enterActivity(p,loadMission(p)));
  const [overlay,open]=useState<'map'|'hint'|'more'|'appearance'|'example'>();
  const [pending,wait]=useState<'project'|'award'>();
  const [earned,setEarned]=useState(0);
  const [draft,setDraft]=useState<{mission:Mission;ok:boolean}>();
  const [offline,setOffline]=useState(()=>!navigator.onLine);
  const warning=draft?.mission===m&&!draft.ok;
  const [invalid,error]=useState(false);
  const heading=useRef<HTMLHeadingElement>(null);
  const stage=m.stage, step=m.step, status=taskStatus(p,stage);
  const lesson=lessons[stage];
  const tasks=roadmap.map(task=>({...task,status:taskStatus(p,task.id)}));
  const count=tasks.filter(x=>x.status==='Complete').length;
  const next=nextTask(p);
  const reviewing=status==='Needs review';
  const done=status==='Complete';
  const paid=p.quest?.missions.includes(stage);
  const steps:Step[]=missionSteps(p,m).filter(s=>s!=='learn');
  const index=steps.indexOf(step);
  const paper=paperFor(p,m);
  const stale=!pending && m.base!==p.updatedAt && Object.keys(m.data).length>0;
  const field=(key:Field)=>readField(p,m,key);
  const area=welcomeAreas.find(option=>option.id===prefs.area)?.label;
  const example=exampleFor(p,prefs.department,prefs.area);
  const sample=t(example?.topic??['Study spaces on campus','ক্যাম্পাসে পড়ার জায়গা']);
  const academy=useMemo(()=>stagePractice(stage),[stage]);
  const subject=p.topic||p.domain||p.goal||sample;
  const people=field('who');
  const question=suggestedQuestion(subject,people,field('lens'),bn);
  const fieldValue=(k:Field)=>k==='lens'?t(lenses.find(l=>l[0]===field(k))??['',''])
    :k==='decision'?t(decision[field(k)]??['',''])
    :k==='experience'?t(experience.find(x=>x[0]===field(k))??[field(k),field(k)]):field(k);
  const prompt=(k:Field)=>k==='reason'&&stage==='question'?tr('Why are you changing the question? (optional)','প্রশ্ন কেন বদলাচ্ছেন? (ঐচ্ছিক)'):t(fieldLabels[k]);
  const title=index===0?t(lesson.title):step in fieldLabels?prompt(step as Field):step==='review'?tr('Check your work','আপনার কাজ মিলিয়ে দেখুন'):
    step==='source'?tr('Choose one paper','একটি গবেষণাপত্র বাছুন'):step==='done'&&done?tr('Milestone reached','ধাপটি শেষ হয়েছে'):t(lesson.title);
  const needRest=tr('The project changed. Your earlier draft is shown below. Copy anything you need before restarting this mission.','প্রকল্প বদলেছে। আগের খসড়া নিচে আছে। আবার শুরুর আগে দরকারি লেখা কপি করে রাখুন।');
  const incompatible=step==='source'&&stage==='screen'&&paper&&(paper.screeningDraft||(paper.screeningEvents?.length??0)>=screeningEventLimit);
  const practice=stage==='extract'||stage==='writing'||stage==='publication'?practices[stage]:undefined;

  useEffect(()=>{
    if(!pending)setDraft({mission:m,ok:saveMission(p.id,m)});
  },[p.id,m,pending]);
  useEffect(()=>{
    const refresh=()=>setOffline(!navigator.onLine);
    window.addEventListener('online',refresh);
    window.addEventListener('offline',refresh);
    return ()=>{window.removeEventListener('online',refresh);window.removeEventListener('offline',refresh);};
  },[]);
  useEffect(()=>{
    if(!warning && !pending)return;
    const guard=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=true;};
    window.addEventListener('beforeunload',guard);
    return ()=>window.removeEventListener('beforeunload',guard);
  },[warning,pending]);
  useLayoutEffect(()=>{
    heading.current?.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
  },[stage,step,m.paper]);
  if(pending && saved && m.base!==p.updatedAt) {
    wait(undefined);
    const fresh=startMission(p,stage);
    set({...fresh,step:'done'});
    if(pending==='award' && done && paid && celebrate)setEarned(score(p.quest,[]).xp-earned);
    else setEarned(0);
  }
  function change(next:Partial<Mission>){
    error(false);set({...m,...next});
  }
  function edit(key:Field,value:string){
    change({data:{...m.data,[key]:value}});
  }
  function move(dest:Step){
    if(dest==='question' && question && !field('question') && m.data.question===undefined) {
      change({step:dest,data:{...m.data,question:question.slice(0,20000)}});
    }else change({step:dest});
  }
  function leave(action:()=>void){
    if((warning || !saved || pending)&&!window.confirm(tr('Some changes may be lost. Leave this mission?','কিছু পরিবর্তন হারাতে পারে। এই ধাপ থেকে বের হবেন?')))return;
    action();
  }
  function choose(id:Stage,edit=false){
    if(pending)return;
    if(Object.keys(m.data).length && !window.confirm(tr('Discard this unfinished mission draft? Saved project work stays intact.','এই অসমাপ্ত খসড়া মুছবেন? প্রকল্পে সংরক্ষিত কাজ ঠিক থাকবে।')))return;
    const newMission=startMission(p,id);
    set(enterActivity(p,edit?{...newMission,step:'learn'}:newMission));error(false);setEarned(0);open(undefined);
  }
  function advance(){
    if(step==='review'){
      const patch=applyMission(p,m);
      if(!saved||!patch){error(true);return;}
      wait('project');update(patch);
    }else if(step==='done'){
      if(done && rewards && !paid){
        if(!saved)return;
        setEarned(score(p.quest,[]).xp);wait('award');
        update({quest:recordMission(p,stage,saved)});
      }else if(!done&&!reviewing)choose(stage,true);
      else if(next&&next.id!==stage)choose(next.id);
      else open('map');
    }else{
      if(step in fieldLabels && !field(step as Field).trim() && step!=='setting'&&step!=='analysisRecord'&&!(step==='reason'&&stage==='question')){
        error(true);return;
      }
      if(step==='source' && (!paper||incompatible)){error(true);return;}
      move(steps[index+1]);
    }
  }
  function actionLabel(){
    if(step==='review')return stage==='question'?tr('Save your question','প্রশ্নটি সংরক্ষণ করুন'):tr('Save to my project','প্রকল্পে রাখুন');
    if(step==='done'){
      if(done&&rewards&&!paid)return tr('Confirm milestone','ধাপটি নিশ্চিত করুন');
      if(!done&&!reviewing)return tr('Continue this mission','এই ধাপ চালিয়ে যান');
      return next&&next.id!==stage?t(lessons[next.id].title):tr('View journey','যাত্রা দেখুন');
    }
    if(step==='analysisRecord'&&!field('analysisRecord'))return tr('Save the plan for later','আপাতত পরিকল্পনা রাখুন');
    if(step==='practice'&&m.practice===undefined)return tr('Skip practice','অনুশীলন এড়িয়ে যান');
    return tr('Continue','এগিয়ে চলুন');
  }
  function suggestion(key:Field,label:string,value=label,i=0){
    const hint=key==='design'?methods[i][bn?4:3]:undefined;
    const Icon=key==='design'?methods[i][0]:key==='lens'?lensIcons[i]:key==='setting'?MapPin:key==='experience'?GraduationCap:Compass;
    return <button type="button" className="mp-option" key={value} aria-pressed={field(key)===value} onClick={()=>edit(key,value)}>
      <Icon size={21}/>{hint?<span>{label}<small>{hint}</small></span>:label}{field(key)===value && <Check size={17}/>}</button>;
  }
  function parts(){
    return <ol className="mp-parts">
      <li><small>{tr('Interest','আগ্রহ')}</small>{subject}</li>
      {people&&<li><small>{tr('Who or what','কাকে বা কী নিয়ে')}</small>{people}</li>}
      {field('lens')&&<li><small>{tr('Aim','লক্ষ্য')}</small>{fieldValue('lens')}</li>}
    </ol>;
  }
  function lensOptions(){
    const course=/AI\b|tools?|অ্যাপ|এআই|টুল/i.test(subject);
    return <div className="mp-options mp-grid">{lenses.map((pair,i)=>i!==5||course||field('lens')===pair[0]?suggestion('lens',t(pair),pair[0],i):null)}</div>;
  }
  function preview(replace=false){
    return <div role="status">{question&&<div className="mp-sample">
      <strong>{tr('Possible question','সম্ভাব্য প্রশ্ন')}</strong>
      <p>{question}</p>
      <small>{tr('The focus tells readers what you will study. The aim tells them what evidence to look for.','কাকে বা কী নিয়ে কাজ করবেন তা স্পষ্ট। লক্ষ্য থেকে বোঝা যায় কী প্রমাণ খুঁজবেন।')}</small>
      {replace&&question!==field('question')&&<button className="button secondary mp-use" type="button" onClick={()=>edit('question',question.slice(0,20000))}>{tr('Use this wording in my draft','এই প্রশ্নটি খসড়ায় নিন')}</button>}
    </div>}</div>;
  }
  function editor(k:Field){
    const ideas:Partial<Record<Field,string[]>>={
      discipline:[prefs.department,area?t(area):'',p.discipline].filter(Boolean),
      topic:[sample,p.goal,p.domain].filter(Boolean),
      setting:[prefs.university,tr('Public archives','সবার জন্য খোলা নথি')].filter(Boolean),
      goal:[sample,tr('How people make decisions','মানুষ কীভাবে সিদ্ধান্ত নেয়')],
      who:[example?t(example.focus):'',tr('university students','বিশ্ববিদ্যালয়ের শিক্ষার্থীরা'),tr('two tools','দুটি টুল'),tr('selected texts','নির্বাচিত লেখা')].filter(Boolean),
      design:methods.map(m=>m[bn?2:1]),
    };
    const hints:Partial<Record<Field,Pair>>={
      objectives:['Start with an action, such as compare, describe or measure.','তুলনা, বর্ণনা বা পরিমাপের মতো কাজ দিয়ে শুরু করুন।'],
      dataPlan:['Where will you get evidence, protect it and keep an unchanged copy?', 'প্রমাণ কোথায় পাবেন? কীভাবে তা নিরাপদে রাখবেন ও মূল কপি অক্ষত রাখবেন?'],
      analysis:['For numbers, consider what to compare. For texts, describe how you will group or interpret them.','সংখ্যা হলে কী তুলনা করবেন ভাবুন। লেখা হলে কীভাবে সাজাবেন বা ব্যাখ্যা করবেন লিখুন।'],
      question:['Can you answer this with evidence you can access? Edit the wording before saving.', 'যে প্রমাণ পেতে পারেন তা দিয়ে কি উত্তর দেওয়া সম্ভব? সংরক্ষণের আগে প্রশ্নটি ঠিক করে নিন।'],
      reason:stage==='question'?['Changing the question flags existing work for review. Earlier versions stay available.','প্রশ্ন বদলালে আগের কাজ আবার মিলিয়ে দেখতে হবে। আগের সংস্করণ থাকবে।']:['Use one clear reason tied to your question.','প্রশ্নের সঙ্গে সম্পর্ক আছে এমন একটি স্পষ্ট কারণ দিন।'],
      ethics:['Check consent, privacy and any required approvals before collecting data. A plan cannot grant approval.','তথ্য নেওয়ার আগে সম্মতি, গোপনীয়তা ও প্রয়োজনীয় অনুমোদন যাচাই করুন। পরিকল্পনা অনুমোদন দেয় না।'],
      analysisRecord:['Leave blank if you have only planned the analysis.','শুধু পরিকল্পনা থাকলে খালি রাখুন।'],
      design:['Explain why the method fits your question.','এই পদ্ধতি আপনার প্রশ্নের সঙ্গে কেন মেলে বুঝিয়ে লিখুন।'],
    };
    const hint=hints[k];
    return <>
      {index===0&&!hint&&<p>{prompt(k)}</p>}
      {k==='objectives'?<blockquote>{field('question')}</blockquote>:k==='lens'||k==='question'&&steps.includes('who')?parts():null}
      {k==='who'&&<p className="mp-subject">{subject}</p>}
      {hint&&<p>{t(hint)}</p>}
      {k==='question'&&!steps.includes('who')&&<details className="mp-reframe">
        <summary>{tr('Build another version','আরেকভাবে প্রশ্ন সাজান')}</summary>
        <label>{prompt('who')}
          <textarea rows={2} maxLength={20000} value={people} onChange={e=>edit('who',e.target.value)}/>
        </label>
        <strong>{prompt('lens')}</strong>
        {lensOptions()}
        {preview(true)}
      </details>}
      {k==='question'&&steps.includes('who')&&question&&question!==field('question')&&<details className="mp-reframe">
        <summary>{tr('Compare my draft with the suggestion','প্রস্তাবিত প্রশ্নের সঙ্গে খসড়া মিলিয়ে দেখুন')}</summary>
        {preview(true)}
      </details>}
      {k==='experience'?experience.map(pair=>suggestion(k,t(pair),pair[0]))
        :k==='decision'?Object.entries(decision).map(([value,label])=>suggestion(k,t(label),value))
        :k==='lens'?<>{lensOptions()}{preview()}</>
        :<>
          <div className={k==='design'?'mp-options mp-grid':'mp-options'}>{Array.from(new Set(ideas[k])).map((option,i)=>suggestion(k,option,option,i))}</div>
          <textarea aria-label={prompt(k)} rows={k==='who'||k==='discipline'||k==='topic'?2:3} maxLength={k==='reason'&&stage==='question'?2000:20000}
            placeholder={tr('Write in your own words…','নিজের ভাষায় লিখুন…')} value={field(k)} onChange={e=>edit(k,e.target.value)}/>
        </>}
    </>;
  }
  function primary(){
    if(pending)return <p>{tr('Keep this page open until your project is saved.','প্রকল্প সংরক্ষণ হওয়া পর্যন্ত পৃষ্ঠাটি খোলা রাখুন।')}</p>;
    if(stale)return <><p role="alert">{needRest}</p>{Object.entries(m.data).map(([key,v])=><blockquote key={key}>{v}</blockquote>)}<button className="button" onClick={()=>choose(stage,true)}>{tr('Restart from current work','বর্তমান কাজ থেকে শুরু করুন')}</button></>;
    if(step in fieldLabels)return editor(step as Field);
    switch(step){
      case 'practice':return practice&&<>
        <small>{tr('Fictional example','কাল্পনিক উদাহরণ')}</small>
        {stage==='extract'&&<p>{t(workedExample(example,stage))}</p>}
        <strong>{t(practice.prompt)}</strong>
        {practice.choices.map((choice,i)=><button className="mp-option" key={i} aria-pressed={m.practice===i} onClick={()=>change({practice:i})}>{t(choice)}</button>)}
        {m.practice!==undefined&&<blockquote role="status"><strong>{m.practice===practice.answer?tr('Exactly. ','ঠিক বলেছেন। '):tr('Compare the two ideas. ','দুটি ধারণা তুলনা করুন। ')}</strong>{t(practice.feedback)}</blockquote>}
      </>;
      case 'source':return <>
        <select aria-label={tr('Choose one paper','একটি গবেষণাপত্র বাছুন')} value={m.paper??''} onChange={e=>{if(!Object.keys(m.data).length||window.confirm(tr('Change paper and discard draft?','খসড়া মুছে অন্য গবেষণাপত্র বাছবেন?')))change({paper:Number(e.target.value),data:{}});}}>
          <option disabled value="">{tr('Select a saved source','সংরক্ষিত উৎস বাছুন')}</option>
          {p.papers.map((x,i)=>stage==='screen'||x.decision==='include'?<option key={i} value={i}>{num(i+1)} · {x.title}</option>:null)}
        </select>
        {paper?<><p>{paper.authors} · {paper.source} · {paper.doi}</p>
          {p.question&&<blockquote>{p.question}</blockquote>}
          <p>{tr('Check who or what was studied, the method and its limits before deciding.','সিদ্ধান্ত নেওয়ার আগে কাদের বা কী নিয়ে গবেষণা হয়েছে, কী পদ্ধতি ব্যবহার হয়েছে ও তার সীমা দেখুন।')}</p>
          <p>{paper.abstract||tr('No abstract. Check the original source.','সারাংশ নেই। মূল উৎস দেখুন।')}</p>
          {stage==='extract'&&p.papers.filter(x=>x!==paper&&x.decision==='include'&&x.finding).slice(0,2).map((x,i)=><blockquote key={i}><strong>{x.title}</strong><p>{x.finding} · {x.locator}</p></blockquote>)}
          {incompatible&&<button className="button" onClick={()=>go('screen')}>{tr('Check existing work in Screening','আগের বাছাই দেখুন')}</button>}</>:<button className="button" onClick={()=>choose(stage==='extract'?'screen':'discover')}>{tr('Start with the previous mission','আগের ধাপ থেকে শুরু করুন')}</button>}
      </>;
      case 'tool':return stage==='discover'?<>
        <p>{tr('Choose words to use in Discover. Avoid private information.','খোঁজার জন্য শব্দ বাছুন। ব্যক্তিগত তথ্য দেবেন না।')}</p>
        <button className="button" onClick={()=>go('library')}>{tr('Use papers I saved','সংরক্ষিত গবেষণাপত্র ব্যবহার করুন')}</button>
        {[subject,subject+' systematic review'].map(q=><button key={q} className="mp-option" onClick={()=>go('paper-search',q.slice(0,200))}>{q}<ArrowRight size={18}/></button>)}
        <button className="text-button" onClick={()=>go('paper-search')}>{tr('Search for something else','অন্য কিছু খুঁজুন')}</button>
      </>:stage==='writing'?<button className="button" onClick={()=>go('writing')}>{tr('Open Manuscript Studio','ম্যানুস্ক্রিপ্ট স্টুডিও খুলুন')}</button>:<>
        <button className="button" onClick={()=>go('publish-hub')}>{tr('Explore journals and conferences','জার্নাল ও সম্মেলন খুঁজুন')}</button>
        <button className="mp-option" onClick={()=>go('publication')}>{tr('Record my checks','যাচাইয়ের বিবরণ রাখুন')}</button>
      </>;
      case 'review':return <>
        {steps.filter((k):k is Field=>k in fieldLabels&&k!=='lens'&&k!=='who'&&!!field(k as Field)).map(k=><button className="mp-row" key={k} onClick={()=>move(k)}><small>{prompt(k)}</small><span>{fieldValue(k)}</span></button>)}
      </>;
      case 'done':return <>
        <p role="status">{done?t(lesson.title):reviewing?tr('Your question changed. Recheck this work in Research tools.','প্রশ্ন বদলেছে। গবেষণার সরঞ্জামে এই কাজ মিলিয়ে দেখুন।'):tr('Saved so far. There’s more to do in this mission.','এ পর্যন্ত সংরক্ষিত হয়েছে। এই ধাপে আরও কিছু কাজ বাকি।')}</p>
        {done&&stage==='question'&&<blockquote>{p.question}</blockquote>}
        {done&&paid&&saved&&rewards&&celebrate&&earned>0&&<div className="mp-sample mp-award" role="status"><Award size={36}/><strong>{tr('You did it!','দারুণ! আপনি একটি ধাপ শেষ করেছেন।')}</strong><p>+{num(earned)} {tr('Research XP','গবেষণা পয়েন্ট')}</p></div>}
        {done&&<button className="mp-option" onClick={()=>choose(stage,true)}>{tr('Review this mission','ধাপটি আবার দেখুন')}</button>}
      </>;
    }
  }

  function map(){
    const progress=readProgress();
    const skills=practiceLessons.filter(l=>lessonMastered(l,progress[l.id])).map(l=>l.id);
    return <div className="mp-map">
      {rewards&&saved&&<p><Award size={20}/> {num(score(p.quest,skills).xp)} {tr('Research XP · Tracks activity, not study quality.','গবেষণা পয়েন্ট · কাজের অগ্রগতি বোঝায়, মান নয়।')}</p>}
      {chapters.map((ch,i)=>{
        const Icon=icons[i];
        return <section key={ch}>
          <h3><Icon/> {t(regions[i])}</h3>
          {tasks.filter(x=>x.group===ch).map(task=><button key={task.id} className="mp-option" aria-current={stage===task.id?'step':undefined}
            onClick={()=>stage===task.id?open(undefined):choose(task.id)}>
            {p.quest?.missions.includes(task.id)&&rewards&&saved&&<Award size={18}/>}
            {t(lessons[task.id].title)}
            <small>{task.status==='Complete'?tr('Complete','সম্পন্ন'):task.status==='Needs review'?tr('Needs review','আবার দেখুন'):stage===task.id?tr('Here','বর্তমান'):tr('Unfinished','অসমাপ্ত')}</small>
          </button>)}
        </section>;
      })}
    </div>;
  }
  const n=step==='done'?steps.length:index+1;
  const Icon=step==='done'&&done?Award:icons[chapters.indexOf(tasks.find(x=>x.id===stage)!.group)];
  const failed=warning||saveState.startsWith('Could not save');
  const saving=!saved||!!pending||draft?.mission!==m;
  const SaveIcon=conflict||failed?CircleAlert:saving?LoaderCircle:offline?WifiOff:CircleCheck;
  const statusText=conflict?tr('Conflict detected — review','অন্য পরিবর্তন পাওয়া গেছে — দেখে নিন')
    :failed?tr('Save failed — retry','সংরক্ষণ করা যায়নি — আবার চেষ্টা করুন')
    :saving?tr('Saving…','সংরক্ষণ হচ্ছে…')
    :offline?tr('Offline — saved on this device','অফলাইন — এই ডিভাইসে সংরক্ষিত')
    :tr('Saved on this device','এই ডিভাইসে সংরক্ষিত');
  function retry(){
    if(warning)setDraft({mission:m,ok:saveMission(p.id,m)});
    if(saveState.startsWith('Could not save'))onRetry();
  }
  const more=tr('More','আরও');
  const appearance=tr('Appearance','রং ও থিম');
  const showAction=!stale&&!pending&&step!=='tool'&&!(step==='source'&&(!paper||incompatible));
  return <section className="mp" aria-label={tr('Research Quest','গবেষণা অভিযান')}>
    <div className="mp-bar mp-context">
      <strong><Compass size={23} aria-hidden="true"/> Research Atlas</strong>
      <span role="status" title={statusText}>
        <SaveIcon size={17} aria-hidden="true"/>
        <span className="visually-hidden">{statusText}</span>
      </span>
      {languageControl}
      <button className="text-button" onClick={()=>leave(exit)}>{tr('Save and exit','রেখে বের হোন')}</button>
      <button className="icon-button" aria-label={more} title={more} aria-haspopup="dialog" onClick={()=>open('more')}><Ellipsis/></button>
    </div>
    {(conflict||failed)&&<div className="mp-alert" role="alert">
      <button className="text-button" onClick={conflict?onReview:retry}>{statusText}</button>
      {warning&&<small>{tr('Copy your draft before leaving.','বের হওয়ার আগে খসড়া কপি করে রাখুন।')}</small>}
    </div>}
    <div className="mp-count">
      <span>{tr(`Step ${num(n)} of ${num(steps.length)}`,`ধাপ ${num(n)} / ${num(steps.length)}`)}</span>
      <button className="text-button" aria-haspopup="dialog" onClick={()=>open('map')}>
        <Map size={16} aria-hidden="true"/>{tr('Research progress','গবেষণার অগ্রগতি')} {num(count)}/{num(tasks.length)}
      </button>
    </div>
    <progress aria-label={t(lesson.title)} value={n} max={steps.length}/>
    <div className="mp-main" key={stage+step}>
      {index===0||step==='done'?<div className="mp-art" aria-hidden="true">
        <svg viewBox="0 0 350 86" fill="none">
          <path d="M0 71Q66 78 119 35T223 41Q248 51 296 14T350 78H0Z" fill="currentColor" opacity=".09"/>
          <path d="M47 46C87 0 163 86 223 41S302 13 325 39" stroke="currentColor" strokeWidth="2" strokeDasharray="3 6" strokeLinecap="round"/>
          <circle cx="109" cy="39" r="4" fill="#D09B44"/><circle cx="210" cy="49" r="4" fill="currentColor"/>
          <g stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round">
            <path d="m255 59 38-11 33 8-37 13z" fill="#9CD8C7"/>
            <path d="M255 59v7l34 11 37-14v-7l-37 13Z" fill="var(--ref-panel)"/>
            <path d="M263 25q14-10 28 2 10-8 26-5l-1 30q-14-4-26 6-10-10-27-4z" fill="var(--ref-panel)"/>
            <path d="m291 27-1 31m-21-26q6-4 15 1m-15 7q6-4 15 1m12-9 13-3m-13 11 13-3"/>
            <path d="M303 21v17l4-3 4 1V21" fill="#F3B85E"/>
          </g>
        </svg>
        <div className="mp-symbol"><Icon size={34}/></div>
      </div>:null}
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      {paper&&step!=='practice'&&step!=='done'&&<strong>{paper.title}</strong>}
      {primary()}
      {invalid&&<p role="alert">{step==='review'?tr('Cannot save this change. Check your entries or open Research tools to review the history limit.','পরিবর্তন রাখা যায়নি। লেখা বা সরঞ্জামে ইতিহাসের সীমা দেখুন।'):tr('Choose an option or enter your answer first.','আগে একটি বাছুন বা উত্তর লিখুন।')}</p>}
    </div>
    {(index>0||showAction)&&!stale&&!pending&&<div className="mp-bar mp-bottom">
      {index>0&&<button className="text-button" onClick={()=>move(steps[index-1])}><ArrowLeft size={17}/>{tr('Back','আগের ধাপ')}</button>}
      {showAction&&<button className="button"
        disabled={(step==='review'||step==='done'&&done&&rewards&&!paid)&&!saved} onClick={advance}>{actionLabel()}<ArrowRight size={17}/></button>}
    </div>}
    {!stale&&!pending&&step!=='done'&&<div className="mp-bar mp-help">
      {step!=='practice'&&<button className="text-button" aria-haspopup="dialog" onClick={()=>open('example')}><BookOpen size={17}/>{tr('See an example','উদাহরণ দেখুন')}</button>}
      <button className="text-button" aria-haspopup="dialog" onClick={()=>open('hint')}><CircleHelp size={17}/>{tr('Need help?','সাহায্য চান?')}</button>
    </div>}
    {(overlay==='hint'||overlay==='example')&&<MissionTutor stage={stage} step={step} example={example} practice={academy} start={overlay} close={()=>open(undefined)}/>}
    {(overlay==='map'||overlay==='appearance'||overlay==='more')&&<AtlasDialog key={overlay} sheet closeLabel={tr('Close','বন্ধ করুন')}
      title={overlay==='map'?tr('My journey','আমার যাত্রা'):overlay==='more'?more:appearance} onClose={()=>open(undefined)}>
      {overlay==='map'?map():overlay==='more'?<div className="mp-menu">
        <h3>{p.title}</h3>
        <button className="mp-option" onClick={()=>leave(()=>go('projects'))}><FolderOpen size={19}/>{tr('My projects','আমার প্রকল্পগুলো')}</button>
        <button className="mp-option" onClick={()=>leave(tools)}><FlaskConical size={19}/>{tr('Research tools','গবেষণার সরঞ্জাম')}</button>
        <button className="mp-option" onClick={()=>open('appearance')}><Palette size={19}/>{appearance}</button>
      </div>:<div className="mp-menu">
        <h3>{tr('Theme','থিম')}</h3>
        <div className="mp-options">{(['light','dark','system'] as const).map((appearance,i)=>
          <button key={appearance} className="mp-option" aria-pressed={prefs.appearance===appearance}
            onClick={()=>preferences({appearance,status:prefs.status==='new'?'skipped':prefs.status})}>
            {(bn?['উজ্জ্বল','গাঢ়','ডিভাইসের মতো']:['Light','Dark','Match my device'])[i]}
          </button>)}
        </div>
        <h3>{tr('Colour','রং')}</h3>
        <div className="mp-options">{palettes.map(([palette,en,bd])=>
          <button key={palette} className="mp-option" aria-pressed={prefs.palette===palette}
            onClick={()=>preferences({palette,status:prefs.status==='new'?'skipped':prefs.status})}>{tr(en,bd)}</button>)}
        </div>
      </div>}
    </AtlasDialog>}
  </section>;
}
