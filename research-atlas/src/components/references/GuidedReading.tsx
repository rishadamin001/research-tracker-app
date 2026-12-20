import { useState } from 'react';
import { BookOpen, Split } from 'lucide-react';
import { useGuided } from '../guided/context';
import type { Paper, Project } from '@/lib/model';
import type { LibraryEntry } from '@/lib/atlas-library';
import { DiscoverySourceLinks } from '../discovery/DiscoverySourceLinks';

function PaperNotes({paper}:{paper:Paper}){
  const {bn}=useGuided();
  return <div>
    <strong>{paper.title}</strong>
    {paper.methods && <p>{bn?'পদ্ধতি':'Methods'} · {paper.methods}</p>}
    {paper.finding && <p>{bn?'ফলাফল':'Finding'} · {paper.finding}</p>}
    {paper.locator && <p>{bn?'লেখায় অবস্থান':'Source location'} · {paper.locator}</p>}
    {!paper.finding && !paper.methods && <p>{bn?'এখনো পদ্ধতি বা ফলাফল লেখা হয়নি।':'No method or finding recorded yet.'}</p>}
    <DiscoverySourceLinks paper={paper}/>
  </div>;
}

export function GuidedReading({entry,project,screen,link}:{
  entry:LibraryEntry;project?:Project;screen:(projectId:string,paperId:string)=>void;link:()=>void;
}){
  const {bn}=useGuided();
  const [compare,setCompare]=useState('');
  const current=entry.links.find(item=>item.projectId===project?.id)?.paper;
  const paper=current ?? entry.paper;
  const sources=current && project ? project.papers.filter(item=>item!==current):[];
  const selected=compare? sources[Number(compare)] : undefined;
  return <section className="guided-reading" aria-label={bn?'পড়ার সহায়তা':'Reading guide'}>
    <h3><BookOpen size={17} aria-hidden="true"/>{bn?'শিরোনামটি কী নিয়ে?':'What does the title tell you?'}</h3>
    <p>{bn?'কী নিয়ে গবেষণা হয়েছে, তা খেয়াল করুন। সারসংক্ষেপ পড়ে আপনার ধারণা মিলিয়ে দেখুন।':'Identify what was studied. Read the abstract to check your first impression.'}</p>
    <h4>{bn?'সারসংক্ষেপ':'Abstract'}</h4>
    <p>{paper.abstract || (bn?'সারসংক্ষেপ পাওয়া যায়নি। মূল উৎস দেখুন।':'No abstract available. Try the original source.')}</p>
    <DiscoverySourceLinks paper={paper}/>
    <h4>{bn?'এটি কি আপনার কাজে লাগবে?':'Does it help answer your question?'}</h4>
    {project?.question && <p><bdi>{project.question}</bdi></p>}
    <p>{bn?'পুরো লেখায় পদ্ধতি দেখুন। গবেষকেরা কীভাবে ফল পেয়েছেন? কাজে লাগলে পৃষ্ঠা বা অংশের নামসহ একটি ফল লিখুন।':'Check the methods in the full paper. How did the authors get their results? If useful, record one finding with a page or section.'}</p>
    <div className="button-row">
      {current && project ? <>
        <button type="button" className="button secondary" onClick={()=>screen(project.id,current.id)}>{bn?'রাখবেন কি না ঠিক করুন':'Screen for this project'}</button>
        {current.decision==='include' && current.id && project.papers.filter(p=>p.id===current.id).length===1 &&
          <a className="button secondary" href={'#extract?'+new URLSearchParams({paper:current.id})}>{bn?'ফলাফল ও উৎস লিখুন':'Record finding and source'}</a>}
      </> : <button type="button" className="button secondary" onClick={link}>{bn?'প্রকল্পের সঙ্গে যুক্ত করুন':'Link to a project'}</button>}
    </div>
    {sources.length>0 && <details>
      <summary><Split size={16} aria-hidden="true"/> {bn?'দুটি গবেষণাপত্রের নোট মেলান':'Compare notes on two papers'}</summary>
      <label className="field"><span>{bn?'এই প্রকল্পের অন্য লেখা':'Another paper in this project'}</span>
        <select value={compare} onChange={e=>setCompare(e.target.value)}>
          <option value="">{bn?'গবেষণাপত্র বেছে নিন':'Choose a paper'}</option>
          {sources.map((source,index)=><option key={index} value={index}>{source.title}</option>)}
        </select>
      </label>
      {selected && <div className="guided-compare"><PaperNotes paper={paper}/><PaperNotes paper={selected}/></div>}
    </details>}
  </section>;
}
