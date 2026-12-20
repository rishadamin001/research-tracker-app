import { z } from 'zod';
import { workflowStage, type Project, type Paper } from './model';
import { nextTask, taskStatus } from './workflow';
import { screeningEventLimit, screeningEventSchema } from './evidence-ledger';
import { questionVersionLimit } from './research-trail';

const fields = ['discipline','experience','goal','topic','setting','topicRationale','who','lens','question','reason','objectives','decision','finding','locator','design','ethics','analysis','dataPlan','analysisRecord'] as const;
export type Field = typeof fields[number];
const step = z.enum(['learn','practice',...fields,'source','tool','review','done']);
export type Step = z.infer<typeof step>;
const session = z.object({
  version:z.literal(1), stage:workflowStage, step, base:z.string().max(120),
  data:z.partialRecord(z.enum(fields),z.string().max(20000)), paper:z.number().int().min(0).max(1999).optional(),
  updated:z.number().int(), practice:z.number().int().min(0).max(1).optional(),
});
export type Mission = z.infer<typeof session>;
const key=(id:string)=>'atlas-guided-mission-v1:'+id;
export function forgetMission(id:string) {
  try {localStorage.removeItem(key(id));} catch { /* Storage may already be inaccessible. */ }
}
export function saveMission(id:string,m:Mission){
  try{
    const draft=session.parse({...m,updated:Date.now()});
    localStorage.setItem(key(id),JSON.stringify(draft));
    return true;
  }
  catch{return false;}
}
// Renaming changes the project's timestamp, but none of the answers used by a mission.
export function keepMissionAfterRename(before:Project, after:Project) {
  if (before.id!==after.id || before.updatedAt===after.updatedAt) return;
  try {
    const raw=localStorage.getItem(key(before.id));
    if (!raw) return;
    const draft=session.parse(JSON.parse(raw));
    if (draft.base===before.updatedAt) saveMission(before.id,{...draft,base:after.updatedAt});
  } catch { /* A stale or unavailable draft still follows the standard recovery path. */ }
}
export function missionSteps(p:Project,m:Mission):Step[]{
  switch (m.stage){
    case 'profile':return ['learn','discipline','goal','experience','review'];
    case 'topic':return ['learn','topic','setting','topicRationale','review'];
    case 'question':return ['learn',...p.question || p.questionDraft ? [] : ['who','lens'] as const,'question',...p.question ? ['reason'] as const : [],'objectives','review'];
    case 'discover':return ['learn','tool'];
    case 'screen':return ['learn','source','decision','reason','review'];
    case 'extract':return ['learn','practice','source','finding','locator','review'];
    case 'methods':return ['learn','design','ethics','analysis','review'];
    case 'data':return ['learn','dataPlan','analysisRecord','review'];
    case 'writing':case 'publication':return ['learn','practice','tool'];
  }
}
export function startMission(p:Project,stage=nextTask(p)?.id ?? 'publication'):Mission{
  const paper=stage==='screen'?p.papers.findIndex(x=>!['include','exclude'].includes(x.decision)||!x.reason.trim())
    :stage==='extract'?p.papers.findIndex(x=>x.decision==='include'&&!(x.finding&&x.locator)&&!x.evidenceClaims?.some(c=>c.claimType==='finding'&&c.reviewStatus==='reviewed')):-1;
  return {version:1,stage,step:taskStatus(p,stage)==='Complete'?'done':'learn',data:{},base:p.updatedAt,updated:Date.now(),paper:paper<0?undefined:paper};
}
export function loadMission(p:Project):Mission {
  try {
    const m=session.parse(JSON.parse(localStorage.getItem(key(p.id)) ?? 'null'));
    // A revision may have removed the current step. Keep the prior text
    // recoverable, but never apply it to a different project revision.
    if(m.base!==p.updatedAt && Object.keys(m.data).length)return {...m,step:'learn'};
    const status=taskStatus(p,m.stage);
    // A tool may have finished its job while the learner was away (e.g. a first saved paper).
    // A reviewed milestone awaiting explicit confirmation must still be reachable.
    if(m.step==='done' && status==='Complete' && !p.quest?.missions.includes(m.stage))
      return startMission(p,m.stage);
    if(m.step==='done' || status==='Complete' && m.step==='tool')return startMission(p);
    if(m.base!==p.updatedAt){
      if (m.step==='tool' && status!=='Complete' && !p.needsReview.length && missionSteps(p,m).includes('tool'))
        return {...m,base:p.updatedAt};
      return startMission(p);
    }
    if(m.step==='learn' && !Object.keys(m.data).length && p.needsReview.length && status!=='Needs review')
      return startMission(p);
    if(missionSteps(p,m).includes(m.step))return m;
  }catch{ /* Ignore corrupt, incompatible or inaccessible entries. */ }
  return startMission(p);
}
// Navigation and the player resolve the same draft. Workflow owns every completion decision.
export function guidedAction(project?:Project, options:{journey?:boolean;idea?:boolean;goal?:string}={}) {
  if (!project) {
    const actionId=options.journey?'journey':options.idea?'idea':'start';
    return {actionId,titleKey:actionId,explanationKey:options.goal || 'learn',
      destination:actionId==='idea'?'idea':'primer',completionContext:'Not started'} as const;
  }
  const mission=loadMission(project);
  const status=taskStatus(project,mission.stage);
  const explanationKey=mission.base!==project.updatedAt?'recover':status==='Needs review'?'review':
    mission.step==='done'?'confirm':mission.step!=='learn'?'resume':'next';
  return {actionId:'mission', titleKey:mission.stage, explanationKey, destination:'roadmap',
    relevantProjectId:project.id, optionalMissionId:mission.stage, completionContext:status, step:mission.step} as const;
}
export function resumeStage(p:Project){return loadMission(p).stage;}
export function paperFor(p:Project,m:Mission){
  return m.paper===undefined || m.base!==p.updatedAt ? undefined : p.papers[m.paper];
}
export function original(p:Project,m:Mission,key:Field):string{
  const paper=paperFor(p,m);
  switch(key){
    case 'who':case 'lens': return '';
    case 'question':return p.questionDraft??p.question;
    case 'reason':return m.stage==='question'?p.questionDraftReason??'':paper?.reason??'';
    case 'decision':return paper?.decision==='unreviewed'?'':paper?.decision??'';
    case 'finding':case 'locator':return paper?.[key]??'';
    default:return p[key];
  }
}
export function readField(p:Project,m:Mission,key:Field){
  return m.data[key]??original(p,m,key);
}

export function applyMission(p:Project,m:Mission,at=new Date().toISOString()):Partial<Project>|undefined {
  if (p.updatedAt!==m.base)return;
  const value=(k:Field)=>readField(p,m,k);
  const has=(...keys:Field[])=>keys.every(k=>value(k).trim());
  switch(m.stage){
    case 'profile':if(has('discipline','experience','goal'))return {discipline:value('discipline'),goal:value('goal'),experience:value('experience')};break;
    case 'topic':if(has('topic','topicRationale'))return {topic:value('topic'),setting:value('setting'),topicRationale:value('topicRationale')};break;
    case 'question':{
      if(!has('question','objectives') || value('reason').length>2000)return;
      const changed=p.question.trim()!==value('question').trim();
      if(changed && (p.questionVersions?.length??0)>=questionVersionLimit)return;
      return {question:value('question'),objectives:value('objectives'),questionDraft:undefined,questionDraftReason:undefined,
        ...(changed?{questionChangeReason:value('reason').trim()}:{})};
    }
    case 'screen':case 'extract':{
      const paper=paperFor(p,m);
      if(!paper)return;
      const replace=(fields:Partial<Paper>)=>p.papers.map((current,index)=>index===m.paper?{...current,...fields}:current);
      if(m.stage==='extract'){
        if (paper.decision!=='include'||!has('finding','locator'))return;
        return {papers:replace({finding:value('finding'),locator:value('locator')})};
      }
      if (!has('decision','reason') || paper.screeningDraft || value('decision')==='unreviewed' || (paper.screeningEvents?.length??0)>=screeningEventLimit)return;
      const parsed=screeningEventSchema.safeParse({
        id:crypto.randomUUID(),at,stage:'title_abstract',decision:value('decision'),reason:value('reason').trim(),reviewer:'Local reviewer',
        sourceReference:[paper.source,paper.doi||paper.id].filter(Boolean).join(' · ').slice(0,1200)
      });
      if(!parsed.success)return;
      const e=parsed.data;
      return {papers:replace({decision:e.decision,reason:e.reason,screeningEvents:[...(paper.screeningEvents??[]),e]}),
        decisions:[...p.decisions.slice(-299),{at,note:e.decision+' “'+paper.title.slice(0,500)+'” · '+e.reason.slice(0,18000)}]};
    }
    case 'methods':if(has('design','analysis','ethics'))return {design:value('design'),analysis:value('analysis'),ethics:value('ethics')};break;
    case 'data':if(has('dataPlan'))return {dataPlan:value('dataPlan'),analysisRecord:value('analysisRecord')};break;
  }
}
