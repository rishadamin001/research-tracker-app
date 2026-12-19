import {useGuided} from '../guided/context';
import {lessons} from '../guided/MissionContent';
import {banglaLesson} from '../guided/AcademyBn';
import {chapterNames,levelNames,routes,states,titles} from '../guided/QuestBn';
import {quantity} from '@/lib/guided';
import {useState} from 'react';
import {ArrowRight,Award,BookOpen,Check,Compass,FilePenLine,FlaskConical,LibraryBig,RotateCcw} from 'lucide-react';
import {AtlasDialog} from '@/components/shared/AtlasDialog';
import {practiceLessons} from '@/lib/practice-lessons';
import {emptyProgress,lessonMastered,progressKey,readProgress} from '@/components/learning/practiceLessonProgress';
import {PracticeLessonExercise} from '@/components/learning/PracticeLessonExercise';
import '@/components/learning/practice-lessons.css';
import {roadmap,taskStatus,nextTask} from '@/lib/workflow';
import {pathwayFor} from '@/lib/research-pathway';
import {badges,chapters,recordMission,score} from '@/lib/quest';
import type {Project,Stage} from '@/lib/model';
import {AtlasArtwork} from './AtlasArtwork';
import './research-quest.css';

const chapterLabels=['Define your research','Understand evidence','Design and conduct','Share your research'];
const icons=[Compass,LibraryBig,FlaskConical,FilePenLine];
const skills:Record<Stage,string>={profile:'research',topic:'gap',question:'question',discover:'search',screen:'evaluate',extract:'gap',methods:'methods',data:'interpret',writing:'writing',publication:'publish'};

function guidance(p:Project,stage:Stage,bn:boolean){
  const pathway=pathwayFor(p);
  const included=p.papers.filter(item=>item.decision==='include');
  const focus=p.topic || p.domain || p.discipline;
  const items:Record<Stage,[string,string]>={
    profile:[p.goal || (bn?'কী জানতে চান ঠিক করুন।':'Choose what you want to learn.'), 'Start with a curiosity, a problem you noticed, a course topic or a paper. Pick a field, a goal and your experience.'],
    topic:[p.topic || focus,'Compare access, cost and time. Record why the narrower option is feasible.'],
    question:[p.questionDraft || p.question || focus,'Turn the problem into one answerable question. Set an objective for what you will learn. Use a hypothesis only for a prediction you can test.'],
    discover:[p.papers.at(-1)?.title || p.question || focus,'Search two key concepts. Read the abstract before saving a source. A high citation count alone cannot establish reliability.'],
    screen:[p.papers.find(paper=>paper.decision==='unreviewed')?.title || p.papers.at(-1)?.title || (bn?'আগে একটি গবেষণাপত্র রাখুন।':'Save a paper first.'), 'Give a reason tied to your criteria. “Only studied staff, outside our student population” is more useful than “not relevant”.'],
    extract:[included[0]?.title || (bn?'আগে একটি প্রাসঙ্গিক গবেষণাপত্র বাছুন।':'Screen a relevant paper first.'), 'Locate a finding in each included paper. Compare populations, locations, measures and methods. Check conflicting evidence before proposing a gap.'],
    methods:[p.design || p.goal || focus, pathway?.ethicsPrompt || 'Compare evidence access, units of analysis, permissions and resources. Record design, analysis and ethics decisions. A plan does not confer approval.'],
    data:[p.analysisRecord || p.dataPlan || (bn?(pathway?routes[pathway.id][0]:'পদ্ধতি থেকে গবেষণার ধরন বাছুন।'):pathway?.label || 'Choose a pathway in Methods.'),pathway?.analysisPrompt || 'Plan storage and document analysis separately. Record only work actually performed.'],
    writing:[p.title,'Open Manuscript Studio to draft with your evidence.'],
    publication:[p.journalCandidates[0]?.title || (bn?'প্রকাশের জন্য একটি জায়গা বাছুন।':'Shortlist a venue.'), 'Check its audience and policies on the official site. Record your checks and verification notes.'],
  };
  if(!bn)return items[stage];
  const tip=pathway && (stage==='methods'||stage==='data') ? routes[pathway.id][stage==='methods'?1:2] : lessons[stage].concept[1];
  return [items[stage][0],tip];
}

type Props={project:Project;go:(id:Stage|'roadmap')=>void;update:(patch:Partial<Project>)=>void;saved:boolean;unfinished:boolean;rewards:boolean;celebrate:boolean;stage?:Stage};
export function ResearchQuest({project,go,update,saved,unfinished,rewards,celebrate,stage}:Props){
  const {bn,help}=useGuided();
  const tr=(en:string,bangla:string)=>bn?bangla:en;
  const num=(n:number)=>quantity(n,bn);
  const badge=bn?titles:badges;
  const [selected,select]=useState<Stage>();
  const [practice,setPractice]=useState(false);
  const [progress,setProgress]=useState(readProgress);
  const [error,setError]=useState(false);
  const [pending,setPending]=useState<{id:Stage;before:number}>();
  const mastered=practiceLessons.filter(item=>lessonMastered(item,progress[item.id])).map(item=>item.id);
  const ledger=project.quest;
  const earned=score(ledger,mastered);
  const tasks=roadmap.map(task=>({...task,title:tr(task.title,lessons[task.id].title[1]),status:taskStatus(project,task.id)}));
  const complete=tasks.filter(t=>t.status==='Complete').length;
  const next=nextTask(project);
  const active=tasks.find(item=>item.id===selected);
  const lesson=active && practiceLessons.find(item=>item.id===skills[active.id]);
  const [record,tip]=active?guidance(project,active.id,bn):[];
  const done=active && ledger?.missions.includes(active.id);
  const celebrated=saved && pending && ledger?.missions.includes(pending.id) && taskStatus(project,pending.id)==='Complete';
  function close(){select(undefined);setPractice(false);setPending(undefined);setError(false);}
  return <div className="quest">
    {stage ? <button type="button" className="text-button" onClick={()=>select(stage)}><BookOpen size={17}/> {tr('Learn, practice & review mission','শিখুন, চর্চা করুন ও কাজ মিলিয়ে দেখুন')}</button> : <>
      <div className="quest-track">
        <div><strong>{tr(`${complete} of ${tasks.length} research milestones`,`গবেষণার ${num(tasks.length)}টির মধ্যে ${num(complete)}টি ধাপ শেষ`)}</strong><progress aria-label={tr('Current research milestones','গবেষণার অগ্রগতি')} value={complete} max={tasks.length}/></div>
        <div><strong>{tr(`${mastered.length} of ${practiceLessons.length} skills practiced successfully`,`${num(practiceLessons.length)}টি দক্ষতার মধ্যে ${num(mastered.length)}টির অনুশীলন সফল`)}</strong><progress aria-label={tr('Academy skills on this device','এই ডিভাইসে শেখা দক্ষতা')} value={mastered.length} max={practiceLessons.length}/></div>
        {rewards && <details><summary><Award size={18}/> {saved?num(earned.xp)+tr(' Research XP',' গবেষণা পয়েন্ট'):tr('Awaiting save','সংরক্ষণের অপেক্ষা')}</summary>
          {saved && <><strong>{tr(earned.level,levelNames[earned.level])}</strong><p>{tr('Review completed missions to earn badges. Research XP combines this project’s milestones with Academy skills on this device. It measures activity, never scientific quality.','ব্যাজ পেতে শেষ করা কাজ যাচাই করুন। এই প্রকল্পের মাইলফলক ও এই ডিভাইসে শেখা দক্ষতা মিলিয়ে গবেষণা পয়েন্ট হয়। এটি কাজের হিসাব, গবেষণার মানের মাপ নয়।')}</p>
          {Array.from(new Set(ledger?.missions)).map(id=><span className="tag" key={id}><Award size={14}/>{badge[id]}</span>)}</>}</details>}
      </div>
      <div className="quest-path">{chapters.map((group,index)=>{
        const rows=tasks.filter(item=>item.group===group && (!unfinished || item.status!=='Complete'));
        const Icon=icons[index];
        return rows.length>0 && <section key={group} className="quest-chapter">
          <header><Icon size={22}/><div><small>{tr('Chapter','অধ্যায়')} {num(index+1)}</small><h3>{tr(chapterLabels[index],chapterNames[index])}</h3></div></header>
          {rows.map(task=><div className="quest-row" data-next={next?.id===task.id} key={task.id}>
            <button className="task-link" onClick={()=>go(task.id)}>
              <span className="quest-step" aria-hidden="true">{task.status==='Complete'?<Check size={17}/>:task.status==='Needs review'?<RotateCcw size={17}/>:num(roadmap.findIndex(t=>t.id===task.id)+1)}</span>
              <span><strong>{task.title}</strong><small>{bn?(task.status==='Blocked'?(task.id==='screen'?'আগে গবেষণাপত্র রাখুন':'আগে একটি উৎস বাছুন'):states[task.status]):task.status==='Blocked' ? task.id==='screen'?'Save a paper first':'Include a source first':task.status==='Not started'?'Ready to begin':task.status}{next?.id===task.id?tr(' · Next in path',' · পরের ধাপ'):''}</small></span>
            </button>
            <button className="text-button" aria-label={tr('Review mission · ','কাজ যাচাই · ')+task.title} onClick={()=>select(task.id)}><BookOpen size={16}/> {task.status==='Complete'?tr('Review','যাচাই'):tr('Learn','শিখুন')}</button>
          </div>)}
        </section>;
      })}</div>
    </>}
    {active && lesson && <AtlasDialog sheet title={active.title} closeLabel={tr('Close','বন্ধ করুন')} onClose={close}>
      {practice ? <div className="academy">
        {error && <p role="alert">{tr('Practice could not be saved. No new XP recorded.','অনুশীলন সংরক্ষণ করা যায়নি। নতুন পয়েন্ট যোগ হয়নি।')}</p>}
        <PracticeLessonExercise lesson={lesson} guided review={false} progress={progress[lesson.id]??emptyProgress}
          exit={()=>setPractice(false)} openSection={()=>{close();go(active.id);}}
          onProgress={value=>{
            const updated={...readProgress(),[lesson.id]:value};
            try{localStorage.setItem(progressKey,JSON.stringify(updated));setProgress(updated);setError(false);}
            catch{setError(true);}
          }}/>
      </div> : celebrated && celebrate && pending ? <div className="quest-success" role="status"><Award size={42}/><h3>{tr('Mission completed!','কাজ শেষ!')}</h3><p>{badge[pending.id]} · +{num(earned.xp-pending.before)} {tr('Research XP','গবেষণা পয়েন্ট')}</p>
        {next && <button className="button" onClick={()=>{close();go(next.id);}}>{tr('Continue next mission','পরের কাজে যান')}</button>}
        <button className="text-button" onClick={()=>{close();if(stage)go('roadmap');}}>{tr('Return to research path','গবেষণার ধাপে ফিরুন')}</button></div> :
      <div className="quest-review">
        <AtlasArtwork kind={active.group==='Define'?'compass':active.group==='Gather evidence'?'search':'academy'}/>
        <p>{tip}</p>{help&&<p lang="bn">{guidance(project,active.id,true)[1]}</p>}
        <button className="button secondary" onClick={()=>setPractice(true)}><BookOpen size={16}/>{tr('Practice','অনুশীলন')} · {bn?banglaLesson(lesson).title:lesson.title}</button>
        <h3>{tr('Your project','আপনার প্রকল্প')}</h3><p>{record}</p>
        {active.id==='extract' && project.papers.filter(p=>p.decision==='include').length>0 && <details><summary>{tr('Compare reviewed findings','যাচাই করা ফল মেলান')}</summary>
          {project.papers.filter(p=>p.decision==='include').slice(0,5).map((paper,i)=><p key={i}><strong>{paper.title}</strong> · {paper.evidenceClaims?.find(claim=>claim.claimType==='finding'&&claim.reviewStatus==='reviewed')?.claimText || tr('Check this source in Evidence Desk.','প্রমাণের পাতায় উৎসটি যাচাই করুন।')}</p>)}
        </details>}
        <p>{active.status==='Needs review'?tr('Your question changed. Recheck this work.','গবেষণার প্রশ্ন বদলেছে। এই কাজটি আবার দেখুন।'):active.status==='Complete'?tr('Milestone recorded. Review your work for accuracy.','ধাপ শেষ হয়েছে। কাজটি ঠিক আছে কি না মিলিয়ে দেখুন।'):tr(active.detail,lessons[active.id].example[1])}</p>
        <div className="button-row"><button className="button" onClick={()=>{close();go(active.id);}}>{active.id==='writing'?tr('Open Manuscript Studio','পাণ্ডুলিপি স্টুডিও খুলুন'):tr('Apply to my project','আমার প্রকল্পে কাজে লাগান')}<ArrowRight size={17}/></button>
        {active.status==='Blocked' && <button className="button secondary" onClick={()=>{close();go(active.id==='screen'?'discover':'screen');}}>{tr('Open earlier step','আগের ধাপ খুলুন')}</button>}
        {rewards && active.status==='Complete' && (done ? <span role="status">{saved?tr('Badge earned · ','ব্যাজ পেয়েছেন · ')+badge[active.id]:tr('Awaiting successful save','সংরক্ষণের অপেক্ষা')}</span> :
          <button className="button secondary" disabled={!saved} onClick={()=>{
            setPending({id:active.id,before:earned.xp});
            update({quest:recordMission(project,active.id,saved)});
          }}>{tr('Confirm milestone','ধাপ শেষ হওয়া নিশ্চিত করুন')}</button>)}</div>
      </div>}
    </AtlasDialog>}
  </div>;
}
