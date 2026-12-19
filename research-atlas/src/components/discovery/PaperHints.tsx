import {useGuided} from '@/components/guided/context';
import {useEffect,useState} from 'react';
import type {ScholarSuggestion} from '@/lib/scholars';

export function PaperHints({query,change,recent,topic,review,recentStudies,openAccess}:{
  query:string;change:(s:string)=>void;recent:string[];topic?:string;review?:()=>void;recentStudies:()=>void;openAccess?:()=>void;
}) {
  const {bn}=useGuided();
  const [live,setLive]=useState(false),[open,setOpen]=useState(false);
  const [result,setResult]=useState<{term:string;items:ScholarSuggestion[];message:string}>();
  const term=query.trim();
  useEffect(()=>{
    if(!live || !open || term.length<3 || term.length>150)return;
    const controller=new AbortController();
    const timer=setTimeout(async()=>{
      const {scholarSuggestions}=await import('@/lib/scholars');
      const responses=await Promise.allSettled((['topic','work'] as const).map(mode=>scholarSuggestions(mode,term,controller.signal)));
      const items=responses.flatMap(r=>r.status==='fulfilled'?r.value.slice(0,3):[]);
      if(!controller.signal.aborted)setResult({term,items,message:responses.some(r=>r.status==='rejected')?'Some suggestions unavailable. You can still search.':items.length?'':'No suggestions found.'});
    },360);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[term,live,open]);
  return <details className="paper-hints" onToggle={event=>setOpen(event.currentTarget.open)}><summary>{(bn?'খোঁজার পরামর্শ':'Search suggestions')}</summary>
    <div className="button-row">
      {topic && <button className="text-button" type="button" onClick={()=>{setLive(false);change(topic.slice(0,300));}}>{(bn?'আমার বিষয় নিন':'Use my topic')}</button>}
      {[...new Set(recent)].slice(0,3).map(s=><button className="text-button" type="button" key={s} onClick={()=>{setLive(false);change(s);}}>Recent · {s}</button>)}
      {review && <button className="text-button" type="button" onClick={review}>{(bn?'শুধু পর্যালোচনা':'Reviews only')}</button>}
      <button type="button" className="text-button" onClick={recentStudies}>From {new Date().getFullYear()-2}</button>
      {openAccess && <button className="text-button" type="button" onClick={openAccess}>{(bn?'শুধু বিনামূল্যের লেখা':'Open access only')}</button>}
    </div>
    <label style={{display:"flex",alignItems:"center",gap:8}}><input style={{width:"auto",flex:"none"}} type="checkbox" checked={live} onChange={e=>setLive(e.target.checked)}/> {(bn?'পরামর্শ পেতে আমার লেখা শব্দ OpenAlex-এ পাঠান':'Send typed terms to OpenAlex for live suggestions')}</label>
    {live && result?.term===term && <div aria-live="polite">{result.message}{result.items.map(item=>item.id.startsWith('T')?
      <div key={item.id}><button className="text-button" type="button" onClick={()=>{setLive(false);change(item.name.slice(0,300));}}>Topic · {item.name}</button></div>:
      <p key={item.id}><a href={'https://openalex.org/'+item.id} target="_blank" rel="noreferrer">Paper · {item.name} ↗</a></p>)}</div>}
  </details>;
}
