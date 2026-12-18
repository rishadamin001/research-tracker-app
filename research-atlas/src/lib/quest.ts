import type { Project, Stage } from './model';
import { roadmap, taskStatus } from './workflow';

export const rewards = { mission:20, chapter:25, skill:10 };
export const chapters = [...new Set(roadmap.map(task=>task.group))];
export const badges: Record<Stage,string> = {
  profile:'Research compass',topic:'Topic explorer',question:'Question builder',discover:'Literature explorer',
  screen:'Critical reader',extract:'Evidence reviewer',methods:'Method builder',data:'Analysis recorder',
  writing:'Manuscript drafter',publication:'Publication explorer',
};

export function recordMission(project:Project,stage:Stage,saved:boolean):Project['quest'] {
  if(!saved || taskStatus(project,stage)!=='Complete')return project.quest;
  const missions=new Set(project.quest?.missions), completed=new Set(project.quest?.chapters);
  missions.add(stage);
  chapters.forEach((chapter,index)=>{
    if(roadmap.filter(task=>task.group===chapter).every(task=>missions.has(task.id)&&taskStatus(project,task.id)==='Complete'))completed.add(index+1);
  });
  return {version:1, missions:[...missions], chapters:[...completed]};
}

export function score(ledger:Project['quest'], skills:string[]) {
  const xp = new Set(ledger?.missions).size*rewards.mission + new Set(ledger?.chapters).size*rewards.chapter + new Set(skills).size*rewards.skill;
  const level=['Research explorer','Question builder','Evidence investigator','Study designer','Research practitioner'][Math.min(4,Math.floor(xp/80))];
  return {xp,level};
}
