import {useGuided} from './context';
import {navCopy} from '@/lib/guided';
import {studyCopy} from './studyCopy';

export function useStudyLabels(){
  const {bn}=useGuided();
  return (key:keyof typeof studyCopy|keyof typeof navCopy)=>{
    if(!bn)return key;
    return key in studyCopy?studyCopy[key as keyof typeof studyCopy]:navCopy[key as keyof typeof navCopy];
  };
}
