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

function guidance(p:Project,stage:Stage){
  const pathway=pathwayFor(p);
  const included=p.papers.filter(item=>item.decision==='include');
  const focus=p.topic || p.domain || p.discipline;
  const items:Record<Stage,[string,string]>={
    profile:[p.goal || 'Choose what you want to learn.', 'Start with a curiosity, a problem you noticed, a course topic or a paper. Pick a field, a goal and your experience.'],
    topic:[p.topic || focus,'Compare access, cost and time. Record why the narrower option is feasible.'],
    question:[p.questionDraft || p.question || focus,'Turn the problem into one answerable question. Set an objective for what you will learn. Use a hypothesis only for a prediction you can test.'],
    discover:[p.papers.at(-1)?.title || p.question || focus,'Search two key concepts. Read the abstract before saving a source. A high citation count alone cannot establish reliability.'],
    screen:[p.papers.find(paper=>paper.decision==='unreviewed')?.title || p.papers.at(-1)?.title || 'Save a paper first.', 'Give a reason tied to your criteria. “Only studied staff, outside our student population” is more useful than “not relevant”.'],
    extract:[included[0]?.title || 'Screen a relevant paper first.', 'Locate a finding in each included paper. Compare populations, locations, measures and methods. Check conflicting evidence before proposing a gap.'],
    methods:[p.design || p.goal || focus, pathway?.ethicsPrompt || 'Compare evidence access, units of analysis, permissions and resources. Record design, analysis and ethics decisions. A plan does not confer approval.'],
    data:[p.analysisRecord || p.dataPlan || pathway?.label || 'Choose a pathway in Methods.',pathway?.analysisPrompt || 'Plan storage and document analysis separately. Record only work actually performed.'],
    writing:[p.title,'Open Manuscript Studio to draft with your evidence.'],
    publication:[p.journalCandidates[0]?.title || 'Shortlist a venue.', 'Check its audience and policies on the official site. Record your checks and verification notes.'],
  };
  return items[stage];
}

type Props={project:Project;go:(id:Stage|'roadmap')=>void;update:(patch:Partial<Project>)=>void;saved:boolean;unfinished:boolean;rewards:boolean;celebrate:boolean;stage?:Stage};
export function ResearchQuest({project,go,update,saved,unfinished,rewards,celebrate,stage}:Props){
  const [selected,select]=useState<Stage>();
  const [practice,setPractice]=useState(false);
  const [progress,setProgress]=useState(readProgress);
  const [error,setError]=useState(false);
  const [pending,setPending]=useState<{id:Stage;before:number}>();
  const mastered=practiceLessons.filter(item=>lessonMastered(item,progress[item.id])).map(item=>item.id);
  const ledger=project.quest;
  const earned=score(ledger,mastered);
  const tasks=roadmap.map(task=>({...task,status:taskStatus(project,task.id)}));
  const complete=tasks.filter(t=>t.status==='Complete').length;
  const next=nextTask(project);
  const active=tasks.find(item=>item.id===selected);
  const lesson=active && practiceLessons.find(item=>item.id===skills[active.id]);
  const [record,tip]=active?guidance(project,active.id):[];
  const done=active && ledger?.missions.includes(active.id);
  const celebrated=saved && pending && ledger?.missions.includes(pending.id) && taskStatus(project,pending.id)==='Complete';
  function close(){select(undefined);setPractice(false);setPending(undefined);setError(false);}
  return <div className="quest">
    {stage ? <button type="button" className="text-button" onClick={()=>select(stage)}><BookOpen size={17}/> Learn, practice & review mission</button> : <>
      <div className="quest-track">
        <div><strong>{complete} of {tasks.length} research milestones</strong><progress aria-label="Current research milestones" value={complete} max={tasks.length}/></div>
        <div><strong>{mastered.length} of {practiceLessons.length} skills practiced successfully</strong><progress aria-label="Academy skills on this device" value={mastered.length} max={practiceLessons.length}/></div>
        {rewards && <details><summary><Award size={18}/> {saved?earned.xp+' Research XP':'Awaiting save'}</summary>
          {saved && <><strong>{earned.level}</strong><p>Review completed missions to earn badges. Research XP combines this project’s milestones with Academy skills on this device. It measures activity, never scientific quality.</p>
          {Array.from(new Set(ledger?.missions)).map(id=><span className="tag" key={id}><Award size={14}/>{badges[id]}</span>)}</>}</details>}
      </div>
      <div className="quest-path">{chapters.map((group,index)=>{
        const rows=tasks.filter(item=>item.group===group && (!unfinished || item.status!=='Complete'));
        const Icon=icons[index];
        return rows.length>0 && <section key={group} className="quest-chapter">
          <header><Icon size={22}/><div><small>Chapter {index+1}</small><h3>{chapterLabels[index]}</h3></div></header>
          {rows.map(task=><div className="quest-row" data-next={next?.id===task.id} key={task.id}>
            <button className="task-link" onClick={()=>go(task.id)}>
              <span className="quest-step" aria-hidden="true">{task.status==='Complete'?<Check size={17}/>:task.status==='Needs review'?<RotateCcw size={17}/>:roadmap.findIndex(t=>t.id===task.id)+1}</span>
              <span><strong>{task.title}</strong><small>{task.status==='Blocked' ? task.id==='screen'?'Save a paper first':'Include a source first':task.status==='Not started'?'Ready to begin':task.status}{next?.id===task.id?' · Next in path':''}</small></span>
            </button>
            <button className="text-button" aria-label={'Review mission · '+task.title} onClick={()=>select(task.id)}><BookOpen size={16}/> {task.status==='Complete'?'Review':'Learn'}</button>
          </div>)}
        </section>;
      })}</div>
    </>}
    {active && lesson && <AtlasDialog sheet title={active.title} onClose={close}>
      {practice ? <div className="academy">
        {error && <p role="alert">Practice could not be saved. No new XP recorded.</p>}
        <PracticeLessonExercise lesson={lesson} guided review={false} progress={progress[lesson.id]??emptyProgress}
          exit={()=>setPractice(false)} openSection={()=>{close();go(active.id);}}
          onProgress={value=>{
            const updated={...readProgress(),[lesson.id]:value};
            try{localStorage.setItem(progressKey,JSON.stringify(updated));setProgress(updated);setError(false);}
            catch{setError(true);}
          }}/>
      </div> : celebrated && celebrate && pending ? <div className="quest-success" role="status"><Award size={42}/><h3>Mission completed!</h3><p>{badges[pending.id]} · +{earned.xp-pending.before} Research XP</p>
        {next && <button className="button" onClick={()=>{close();go(next.id);}}>Continue next mission</button>}
        <button className="text-button" onClick={()=>{close();if(stage)go('roadmap');}}>Return to research path</button></div> :
      <div className="quest-review">
        <AtlasArtwork kind={active.group==='Define'?'compass':active.group==='Gather evidence'?'search':'academy'}/>
        <p>{tip}</p>
        <button className="button secondary" onClick={()=>setPractice(true)}><BookOpen size={16}/>Practice · {lesson.title}</button>
        <h3>Your project</h3><p>{record}</p>
        {active.id==='extract' && project.papers.filter(p=>p.decision==='include').length>0 && <details><summary>Compare reviewed findings</summary>
          {project.papers.filter(p=>p.decision==='include').slice(0,5).map((paper,i)=><p key={i}><strong>{paper.title}</strong> · {paper.evidenceClaims?.find(claim=>claim.claimType==='finding'&&claim.reviewStatus==='reviewed')?.claimText || 'Check this source in Evidence Desk.'}</p>)}
        </details>}
        <p>{active.status==='Needs review'?'Your question changed. Recheck this work.':active.status==='Complete'?'Milestone recorded. Review your work for accuracy.':active.detail}</p>
        <div className="button-row"><button className="button" onClick={()=>{close();go(active.id);}}>{active.id==='writing'?'Open Manuscript Studio':'Apply to my project'}<ArrowRight size={17}/></button>
        {active.status==='Blocked' && <button className="button secondary" onClick={()=>{close();go(active.id==='screen'?'discover':'screen');}}>Open earlier step</button>}
        {rewards && active.status==='Complete' && (done ? <span role="status">{saved?'Badge earned · '+badges[active.id]:'Awaiting successful save'}</span> :
          <button className="button secondary" disabled={!saved} onClick={()=>{
            setPending({id:active.id,before:earned.xp});
            update({quest:recordMission(project,active.id,saved)});
          }}>Confirm milestone</button>)}</div>
      </div>}
    </AtlasDialog>}
  </div>;
}
