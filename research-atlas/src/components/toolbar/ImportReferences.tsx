import {useEffect, useRef, useState} from 'react';
import {AtlasDialog} from '../shared/AtlasDialog';
import {parseReferences} from '@/lib/manager-exchange';
import {duplicateIndex, needsReview} from '@/lib/reference-list';
import {lookupReference} from '@/lib/reference-lookup';
import type {Reference} from '@/lib/reference-manager';

type Props={existing:Reference[]; close:()=>void; apply:(items:Reference[])=>boolean; review:(item?:Reference,raw?:string)=>void};
export const formats={ris:'RIS',bibtex:'BibTeX',csl:'CSL JSON'};
type Format=keyof typeof formats;
type Preview={rows:{item:Reference;match:string;missing:string[]}[]; errors:string[]};
export function ImportReferences({existing,close,apply,review}:Props){
  const [kind,choose]=useState<Format|'text'>('ris');
  const [raw,write]=useState('');
  const [id,identify]=useState('');
  const [preview,show]=useState<Preview>();
  const [checked,check]=useState(new Set<string>());
  const [error,report]=useState('');
  const [busy,wait]=useState(false);
  const request=useRef<AbortController|null>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>()=>request.current?.abort(),[]);
  useEffect(()=>{if(preview)heading.current?.focus()},[preview]);
  function edit(value:string){
    write(value);report('');
    identify(value.length>1000000?'':value.match(/\b10\.\d{4,9}\/[^\s<>"']+/i)?.[0].replace(/[.,;]+$/,'')??value.match(/\bPMID\s*:?\s*(\d{1,12})\b/i)?.[1]??'');
  }
  async function lookup(){
    const controller=new AbortController();
    request.current=controller;wait(true);report('');
    try{
      const item=await lookupReference(id,controller.signal);
      if(!controller.signal.aborted)review(item,kind==='text'?raw:undefined);
    }catch(e){if(!controller.signal.aborted)report(e instanceof Error?e.message:'Lookup failed. Enter the details manually.')}
    finally{if(!controller.signal.aborted)wait(false)}
  }
  function prepare(format:Format){
    const {items,errors}=parseReferences(raw,format);
    const match=duplicateIndex(existing);
    const rows=items.map(item=>({item,match:match(item,true),missing:needsReview(item)}));
    check(new Set(rows.filter(r=>!r.match).map(r=>r.item.id)));
    show({rows,errors});report('');
  }
  const count=preview?.rows.filter(row=>row.match).length;
  return <AtlasDialog title={preview?'Import preview':'Import references'} onClose={close} sheet>
    {preview?<div className="rm-form">
      <h3 tabIndex={-1} ref={heading}>{preview.rows.length} recognized</h3>
      <p>{count} possible duplicates · {preview.rows.filter(row=>row.missing.length).length} need review · {preview.errors.length} unsupported or malformed</p>
      {preview.errors.map((text,i)=><p key={i}>{text}</p>)}
      {preview.rows.map(({item,match,missing})=><label className="rm-check" key={item.id}>
        <input type="checkbox" checked={checked.has(item.id)} onChange={e=>{
          const next=new Set(checked);if(e.target.checked)next.add(item.id);else next.delete(item.id);check(next);
        }}/><span>{item.title}<small>{item.source} · {item.date??'Undated'} {item.doi}</small>
          {match&&<strong>{match} Save only to keep a separate record.</strong>}
          {!!missing.length&&<small>Missing metadata · {missing.join(', ')}</small>}</span>
      </label>)}
      {error&&<p role="alert">{error}</p>}
      <div className="rm-row"><button className="button" disabled={!checked.size} onClick={()=>{
        if(!apply(preview.rows.map(r=>r.item).filter(item=>checked.has(item.id))))report('Unable to import. Check storage and the 5,000 reference limit.');
      }}>Import selected ({checked.size})</button>
      <button className="button secondary" onClick={()=>{show(undefined);report('')}}>Back</button></div>
    </div>:<div className="rm-form">
      <label>DOI or PMID<input data-initial-focus value={id} maxLength={350} disabled={busy} onChange={e=>identify(e.target.value)}/></label>
      <small>Look up sends only the entered DOI to Crossref or PMID to Europe PMC for PubMed metadata.</small>
      <div className="rm-row">
        {busy?<button className="button secondary" onClick={()=>{request.current?.abort();wait(false)}}>Cancel lookup</button>
          :<button className="button" onClick={lookup} disabled={!id.trim()}>Look up</button>}
        <button className="text-button" disabled={busy} onClick={()=>review(undefined,raw||id)}>Enter manually</button>
      </div>
      {error&&<p role="alert">{error}</p>}
      <h3>File or pasted references</h3>
      <label>Format<select disabled={busy} value={kind} onChange={e=>choose(e.target.value as typeof kind)}>
        {Object.entries(formats).map(([key,label])=><option key={key} value={key}>{label}</option>)}<option value="text">Formatted text</option>
      </select></label>
      <label>Choose file · up to 1 MB<input disabled={busy} type="file" accept=".ris,.bib,.bibtex,.json,.txt" onChange={async e=>{
        const file=e.target.files?.[0];e.target.value='';
        if(!file)return;
        edit('');
        if(file.size>1000000){report('Choose a file up to 1 MB.');return}
        try{
          edit(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()));
          choose(/\.json$/i.test(file.name)?'csl':/\.bib(tex)?$/i.test(file.name)?'bibtex':/\.txt$/i.test(file.name)?'text':'ris');
        }catch{report('Could not read this file. Use UTF-8 text.')}
      }}/></label>
      <label>Paste references<textarea rows={5} maxLength={1000001} disabled={busy} value={raw} onChange={e=>edit(e.target.value)}/></label>
      {kind==='text'?<><small>Formatted text can be ambiguous. Check the first detected ID above or enter each source manually.</small>
        <button disabled={busy||!raw.trim()} className="button secondary" onClick={()=>review(undefined,raw)}>Review manually</button></>
        :<button className="button secondary" disabled={busy||!raw.trim()} onClick={()=>prepare(kind)}>Preview import</button>}
    </div>}
  </AtlasDialog>;
}
