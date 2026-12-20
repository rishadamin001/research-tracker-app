import { BookOpen, CalendarDays, KeyRound, Search, Target, Users } from 'lucide-react';
import type {Project} from '@/lib/model';
import {projectPhrases} from '../discovery/guided-phrases';
import {useGuided} from './context';
import './DiscoverChoices.css';

const paths = [
  ['topic',Target,'Papers about my topic','আমার বিষয়ের গবেষণাপত্র'],
  ['recent',CalendarDays,'Recent studies','সাম্প্রতিক গবেষণা'],
  ['review',BookOpen,'Review papers','পর্যালোচনা নিবন্ধ'],
  ['open',KeyRound,'Free-to-read papers','বিনামূল্যে পড়ার মতো গবেষণাপত্র'],
  ['specific',Search,'Something specific','নির্দিষ্ট কিছু'],
] as const;
export type SearchPath = typeof paths[number][0];

export function DiscoverChoices({choose,project}:{project?:Project;choose:(intent:SearchPath)=>void}){
  const {bn,help}=useGuided();
  return <div className="gd-choices" data-tour="discover-query">
    <h2>{bn?'কী খুঁজছেন?':'What are you looking for?'}</h2>
    <div className={project?'gd-project-paths':undefined}>{paths.map(([id,Icon,en,bangla])=>
      <button type="button" key={id} onClick={()=>choose(id)}>
        <Icon aria-hidden="true"/>{id==='topic' && project?.question.trim() ? (bn?'আমার প্রশ্নের জন্য লেখা খুঁজুন':'Find papers for my question') : bn?bangla:en}
      </button>)}
      {project && <a href="#paper-search?section=scholars&task=topic"><Users aria-hidden="true"/>{bn?'আমার বিষয়ের গবেষক খুঁজুন':'Find researchers on my topic'}</a>}
    </div>
    {(bn||help)&&<details lang="bn"><summary>বাংলা সাহায্য</summary>
      <p>আগের গবেষণা একসঙ্গে বুঝতে পর্যালোচনা নিবন্ধ (Review paper) বেছে নিন। সাম্প্রতিক গবেষণার জন্য এ বছর ও আগের দুই বছরের লেখা দেখানো হবে। খোঁজার আগে আপনি শব্দ ও শর্ত বদলাতে পারেন।</p>
    </details>}
  </div>;
}

const computing=[
  ['AI use in universities','বিশ্ববিদ্যালয়ে এআই ব্যবহার'],
  ['Technology adoption by students','শিক্ষার্থীদের প্রযুক্তি গ্রহণ'],
  ['Digital banking in Bangladesh','বাংলাদেশে ডিজিটাল ব্যাংকিং'],
  ['User satisfaction with information systems','তথ্যব্যবস্থায় ব্যবহারকারীর সন্তুষ্টি'],
];
export function DiscoverExamples({project,apply}:{project?:Project;apply:(value:string)=>void}){
  const {bn,prefs}=useGuided();
  const phrases=project && projectPhrases(project);
  if(phrases?.length)return <div className="gd-examples">
    <small>{bn?'প্রস্তাবিত শব্দ · বেছে নিয়ে বদলান। খোঁজার আগে ইংরেজি শব্দও দেখে নিন।':'Suggested searches · Choose a phrase, then edit it before searching.'}</small>
    {phrases.map(({text,hint})=><button type="button" className="text-button" key={text} onClick={()=>apply(text)}>
      {bn&&hint?hint+' · ':''}<bdi lang={hint?'en':undefined}>{text}</bdi></button>)}
  </div>;
  const ideas=/information systems/i.test(prefs.department)||prefs.area==='computing'?computing:
    [[prefs.department||'Student study spaces',prefs.department||'শিক্ষার্থীদের পড়ার জায়গা']];
  return <div className="gd-examples">
    <small>{bn?'খোঁজার শব্দ বেছে নিয়ে বদলাতে পারেন':'Pick a phrase to edit'}</small>
    {ideas.map(([term,hint])=><button type="button" className="text-button" key={term} onClick={()=>apply(term)}>
      {bn&&term!==hint?hint+' · ':''}<span lang={term===hint?undefined:'en'}>{term}</span></button>)}
  </div>;
}

export const bnPaperOrder={
  quartile:'POSI কোয়ার্টাইল · আগে Q1',impact:'বিষয় অনুযায়ী সমন্বিত উদ্ধৃতি · বেশি আগে',
  citations:'উদ্ধৃতি · বেশি আগে',newest:'নতুন আগে',oldest:'পুরোনো আগে',
  readingCost:'পড়ার খরচ · কম আগে',readingCostHigh:'পড়ার খরচ · বেশি আগে',
  journalFee:'প্রকাশের খরচ · কম আগে',journalFeeHigh:'প্রকাশের খরচ · বেশি আগে',original:'প্রাসঙ্গিকতা · উৎসের ক্রম',
};
