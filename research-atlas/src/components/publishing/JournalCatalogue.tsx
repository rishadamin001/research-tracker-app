import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import { requestProviderData } from '@/lib/provider-search-request';
import { normalizeIssn } from '@/lib/ranking';

const response = z.object({results:z.array(z.object({
  display_name:z.string(), id:z.string().regex(/^https:\/\/openalex[.]org\/[PS]\d+$/),
  issn_l:z.string().nullish(), host_organization_name:z.string().nullish(),
})).max(20), meta:z.object({count:z.number()})});
export function JournalCatalogue({subject}:{subject:(value:string)=>void}) {
  const [mode,setMode]=useState('Title'),[term,setTerm]=useState(''),[message,setMessage]=useState('');
  const [list,setList]=useState<z.infer<typeof response>>();
  const request=useRef<AbortController|null>(null);
  const [publisher,setPublisher]=useState(''),[page,setPage]=useState(1);
  useEffect(()=>()=>request.current?.abort(),[]);
  function reset(){request.current?.abort();setList(undefined);setMessage('');setPublisher('');}
  async function lookup(n:number,id:string) {
    reset();
    if(mode==='Subject'){ subject(term.trim());setMessage('Subject prepared above. Find candidate journals using related publications.');return; }
    const controller=new AbortController(); request.current=controller;
    setMessage('Searching OpenAlex…');
    try {
      const params=new URLSearchParams({per_page:'20',page:String(n)});
      const publishers=mode==='Publisher'&&!id;
      if(!publishers) params.set('filter','type:journal'+(id?',host_organization:'+id:mode==='ISSN'?',issn:'+normalizeIssn(term.trim()):''));
      if(!id && mode!=='ISSN') params.set('search',term.trim());
      const data=await requestProviderData('OpenAlex','https://api.openalex.org/'+(publishers?'publishers':'sources')+'?'+params,raw=>response.parse(raw),controller.signal);
      controller.signal.throwIfAborted();setPublisher(id);setPage(n);setList(data);setMessage(data.meta.count+' '+(publishers?'publishers':'journals')+' · Page '+n);
    } catch { if(!controller.signal.aborted)setMessage('Check your search or try again later.'); }
  }
  return <details className="panel"><summary>Browse journal catalogue</summary>
    <form className="button-row" onSubmit={e=>{e.preventDefault();void lookup(1,'');}}>
      <label>Find by<select value={mode} onChange={e=>{reset();setMode(e.target.value);}}>{['Title','ISSN','Publisher','Subject'].map(m=><option key={m}>{m}</option>)}</select></label>
      <label>Catalogue keywords<input value={term} onChange={e=>{reset();setTerm(e.target.value);}} required minLength={3} maxLength={120}/></label>
      <button className="button secondary">{mode==='Subject'?'Prepare subject match':'Search catalogue'}</button>
    </form>
    <p role="status">{message}</p>
    {list?.results.map(item=><p key={item.id}>{item.id.includes('/P')?<button className="text-button" onClick={()=>void lookup(1,item.id.split('/').pop()!)}>{item.display_name}</button>:<><a href={item.id} target="_blank" rel="noreferrer">{item.display_name}</a> · {item.host_organization_name} {item.issn_l}</>}</p>)}
    {list && <div className="button-row">{page>1 && <button className="text-button" onClick={()=>void lookup(page-1,publisher)}>Previous catalogue page</button>}
      {page<500 && page*20<list.meta.count && <button className="text-button" onClick={()=>void lookup(page+1,publisher)}>Next catalogue page</button>}</div>}
  </details>;
}
