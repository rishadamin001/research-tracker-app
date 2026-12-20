import {useState} from 'react';
import {BookOpenText} from 'lucide-react';
import {useGuided} from './context';
import {AtlasDialog} from '../shared/AtlasDialog';
import type {View} from '../workspace/useAtlasNavigation';

export const terms = {
  'Research question':['গবেষণার প্রশ্ন','What do you want to find out?', 'যেমন, সন্ধ্যার পর শিক্ষার্থীরা কোথায় পড়েন?'],
  'Research objective':['গবেষণার উদ্দেশ্য','A specific action to answer your question.', 'যেমন, দুই এলাকার পড়ার জায়গার তুলনা করা।'],
  'Research gap':['আগের গবেষণায় যে প্রশ্নের উত্তর স্পষ্ট নয়','What is still uncertain after comparing studies?', 'দিনের পড়ার অভ্যাস নিয়ে কাজ হয়েছে। রাতের অভ্যাস নিয়ে কী জানা গেছে? আরও উৎস দেখে যাচাই করুন।'],
  'Literature review':['আগের গবেষণার পর্যালোচনা','Compare earlier studies to see where they agree and differ.', 'একই বিষয়ে কোন গবেষণায় কী মিল বা অমিল আছে, পদ্ধতিসহ দেখুন।'],
  'Methodology':['গবেষণার পদ্ধতি ও পরিকল্পনা','How and why you chose to study the question this way.', 'অভিজ্ঞতা জানতে সাক্ষাৎকার কেন বাছলেন তা বলুন।'],
  'Population':['গবেষণায় যাদের বা যা নিয়ে জানতে চান','The whole group you want to understand.', 'যেমন, একটি বিশ্ববিদ্যালয়ের সব শিক্ষার্থী।'],
  'Sample':['গবেষণার জন্য বেছে নেওয়া অংশ','The part of that group that you actually study.', 'যেমন, ওই বিশ্ববিদ্যালয়ের যেসব শিক্ষার্থী সাক্ষাৎকার দিলেন।'],
  'Variable':['যে বিষয়টি মাপেন বা তুলনা করেন','An attribute that can vary.', 'যেমন, প্রতিদিন পড়ার সময়।'],
  'Hypothesis':['যাচাই করা যায় এমন অনুমান','A prediction that evidence can challenge.', 'যেমন, যাতায়াতে সময় বেশি লাগলে পড়ার সময় কম হতে পারে।'],
  'Citation':['তথ্যসূত্রের উল্লেখ','A pointer to the work behind a claim.', 'যাঁর তথ্য ব্যবহার করেছেন, তাঁর লেখা কোথায় পাবেন তা জানান।'],
  'Peer review':['বিশেষজ্ঞের পর্যালোচনা','Other researchers examine a submission.', 'বিষয়টি জানা গবেষকেরা পদ্ধতি ও ফল যাচাই করে মতামত দেন। ভুল থাকতেই পারে।'],
  'Quartile':['একটি বিষয়ে জার্নালের অবস্থানের চার ভাগ','A journal’s ranking group in a subject and year.', 'Q1 প্রথম ভাগ। একটি গবেষণাপত্রের মান বুঝতে তার পদ্ধতিও যাচাই করুন।'],
  'Abstract':['গবেষণার সারাংশ','A short account of the question, method and findings.', 'কাজটি আপনার প্রশ্নের সঙ্গে মেলে কি না জানতে আগে সারাংশ পড়ুন।'],
  'Evidence':['দাবির পক্ষে বা বিপক্ষে প্রমাণ','Information you can check against a claim.', 'কোন পৃষ্ঠা বা সারণিতে ফলটি আছে, লিখে রাখুন।'],
  'Open access':['বিনামূল্যে পড়া যায়','Readers can access the published work freely.', 'পড়তে খরচ না হলেও প্রকাশের ফি থাকতে পারে।'],
} as const;
const topics:Partial<Record<View,keyof typeof terms>>={
  'paper-search':'Abstract',library:'Evidence',guide:'Research gap','publish-hub':'Peer review',conferences:'Peer review',publication:'Quartile',
  question:'Research objective',methods:'Methodology',data:'Variable',screen:'Abstract',extract:'Evidence',discover:'Literature review',
};
export function StudyHelp({view,close}:{view:View;close?:()=>void}){
  const [open,show]=useState(false);
  const {active,bn,help,languageControl}=useGuided();
  if(!active&&!close)return null;
  const term=topics[view]??'Research question';
  const label=help?'বাংলা সাহায্য':bn?'সহজ ভাষায় বুঝুন':'Research terms';
  return <div className="guided-study-tools">
    {view!=='overview'&&view!=='preferences'&&languageControl}
    {!close&&<button className="text-button" type="button" aria-haspopup="dialog" onClick={()=>show(true)} lang={bn||help?'bn':'en'}><BookOpenText size={18}/>{label}</button>}
    {(close||open)&&<AtlasDialog title={label} sheet closeLabel={bn?'বন্ধ করুন':'Close'} onClose={close??(()=>show(false))}>
      <dl className="guided-glossary" lang={bn||help?'bn-BD':'en'}>
        {[term,...(Object.keys(terms) as (keyof typeof terms)[]).filter(k=>k!==term)].map(k=>{
          const [name,en,example]=terms[k];
          return <div key={k}><dt>{bn||help?<>{name} <small lang="en">{k}</small></>:k}</dt><dd>{bn||help?example:en}</dd></div>;
        })}
      </dl>
    </AtlasDialog>}
  </div>;
}
