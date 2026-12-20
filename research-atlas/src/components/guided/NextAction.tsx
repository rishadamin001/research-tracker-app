import { ArrowRight, Compass } from 'lucide-react';
import { guidedAction } from '@/lib/mission';
import type { Project } from '@/lib/model';
import { useGuided } from './context';
import { lessons } from './MissionContent';

export function actionLabel(action:ReturnType<typeof guidedAction>,bn:boolean) {
  const tr=(en:string,bd:string)=>bn?bd:en;
  if(action.actionId==='journey')return tr('Resume Atlas Journey','যেখানে থেমেছিলেন সেখান থেকে শুরু করুন');
  if(action.actionId==='idea')return tr('Continue shaping your idea','ধারণা নিয়ে কাজ চালিয়ে যান');
  if(action.actionId!=='mission')return tr('Start guided research','ধাপে ধাপে শুরু করুন');
  const title=lessons[action.titleKey].title[bn?1:0];
  switch(action.explanationKey){
    case 'recover': return tr('Check your earlier draft','আগের খসড়া মিলিয়ে দেখুন');
    case 'review': return tr('Check again','আবার দেখুন')+' · '+title;
    case 'confirm': return tr('Review milestone','ধাপটি যাচাই করুন')+' · '+title;
    default:return title;
  }
}

export function MissionReturn({project,resume}:{project:Project;resume:()=>void}){
  const {bn}=useGuided();
  const action=guidedAction(project);
  return <button type="button" className="mission-return" onClick={resume}>
    <Compass size={18} aria-hidden="true"/>
    <span>{bn?'গবেষণায় ফিরুন':'Return to Research Quest'} · <strong>{actionLabel(action,bn)}</strong></span>
    <ArrowRight size={16} aria-hidden="true"/>
  </button>;
}
