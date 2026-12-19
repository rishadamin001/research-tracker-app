import {useGuided} from './context';
import {navCopy} from '@/lib/guided';
import {studyCopy} from './studyCopy';

export function useStudyLabels(){
  const {bn}=useGuided();
  return (key:keyof typeof studyCopy|keyof typeof navCopy)=>studyText(key,bn);
}

// For authored step definitions and option labels only. Keep stored values,
// project text and data supplied by other services outside this lookup.
export function studyText(key:string,bn:boolean){
  if(!bn)return key;
  if(Object.hasOwn(studyCopy,key))return studyCopy[key as keyof typeof studyCopy];
  if(Object.hasOwn(navCopy,key))return navCopy[key as keyof typeof navCopy];
  return key;
}

export function useStudyText(){
  const {bn}=useGuided();
  return (key:string)=>studyText(key,bn);
}
