import {useState} from 'react';
import {Plus, X} from 'lucide-react';
import {AtlasDialog} from '../shared/AtlasDialog';
import {normalizeDoi} from '@/lib/model';
import {detailFields, fieldLabels, needsReview, referenceLabels} from '@/lib/reference-list';
import {referenceSchema, referenceTypes, type Reference} from '@/lib/reference-manager';

type Names=Reference['authors'];
function Contributors({people,change,role}:{people:Names,change:(items:Names)=>void,role:'author'|'editor'}){
  return <fieldset><legend>{role==='author'?'Authors':'Editors'}</legend>
    {people.map((person,i)=>{
      const update=(value:Names[number])=>change(people.map((n,j)=>j===i?value:n));
      return <div key={i} className="rm-person">
        {'literal' in person?<label>Organization or full name<input maxLength={500} required value={person.literal} onChange={e=>update({literal:e.target.value})}/></label>:<>
          <label>Family name<input required maxLength={500} value={person.family} onChange={e=>update({...person,family:e.target.value})}/></label>
          <label>Given names<input maxLength={500} value={person.given??''} onChange={e=>update({...person,given:e.target.value||undefined})}/></label>
        </>}
        <button type="button" className="icon-button" aria-label={'Remove '+role+' '+(i+1)} onClick={()=>change(people.filter((_,j)=>j!==i))}><X size={16}/></button>
      </div>;
    })}
    <div className="rm-row">
      <button type="button" className="text-button" disabled={people.length>=500} onClick={()=>change([...people,{family:''}])}><Plus size={15}/>Add {role}</button>
      <button type="button" className="text-button" disabled={people.length>=500} onClick={()=>change([...people,{literal:''}])}>Add organization as {role}</button>
    </div>
  </fieldset>;
}

type Props={initial?:Reference; raw?:string; linked?:boolean; duplicate:(item:Reference)=>string; close:()=>void; apply:(item:Reference)=>boolean};
export function EditReference({initial,raw,linked,duplicate,close,apply}:Props){
  const [draft,set]=useState<Reference>(()=>initial??{id:crypto.randomUUID(),title:'',authors:[],source:'Manual',type:'article-journal'});
  const [error,report]=useState('');
  const [more,expand]=useState(false);
  const optional=detailFields.filter(k=>!draft[k]&&(
    (k==='volume'||k==='issue')&&!['article-journal','chapter','paper-conference','book'].includes(draft.type)
    || (k==='edition'||k==='isbn')&&!['book','chapter','report'].includes(draft.type)
    || k==='pmid'&&draft.type!=='article-journal'
    || (k==='pages'||k==='journal')&&['webpage','dataset','book','thesis','report'].includes(draft.type)
  ));
  const missing=needsReview(draft);
  const match=duplicate(draft);
  function submit(){
    let doi;
    try{doi=draft.doi?.trim()?normalizeDoi(draft.doi):undefined}
    catch{report('Check the DOI or leave it empty.');return}
    const result=referenceSchema.safeParse({...draft,doi});
    if(!result.success){
      const field=result.error.issues[0]?.path[0] as string;
      report('Review '+(fieldLabels[field as keyof typeof fieldLabels]??field)+'. '+(field==='date'||field==='accessed'?'Use YYYY, YYYY-MM or YYYY-MM-DD.':field==='url'?'Enter an HTTP or HTTPS address without credentials.':'Check for missing or invalid values.'));return;
    }
    if(!apply(result.data))report('Unable to apply this change. Check storage and workspace limits.');
  }
  return <AtlasDialog title={initial?'Review reference':'Add reference'} onClose={close} sheet>
    <form className="rm-form" onSubmit={e=>{e.preventDefault();submit()}}>
      {linked&&<p>These corrections apply only in Reference Manager. Your Library and manuscript stay unchanged.</p>}
      {raw&&<blockquote>{raw}</blockquote>}
      <label>Reference type<select data-initial-focus value={draft.type} onChange={e=>set({...draft,type:e.target.value as Reference['type']})}>{referenceTypes.map(t=><option key={t} value={t}>{referenceLabels[t]}</option>)}</select></label>
      <label>Title<textarea required rows={2} maxLength={20000} value={draft.title} onChange={e=>set({...draft,title:e.target.value})}/></label>
      <Contributors role="author" people={draft.authors} change={authors=>set({...draft,authors})}/>
      <Contributors role="editor" people={draft.editors??[]} change={editors=>set({...draft,editors:editors.length?editors:undefined})}/>
      <div className="rm-fields">{detailFields.filter(k=>more||!optional.includes(k)).map(k=>
        <label key={k}>{fieldLabels[k]}<input placeholder={k==='date'||k==='accessed'?'YYYY or YYYY-MM-DD':undefined} maxLength={k==='url'?2048:500} value={draft[k]??''} onChange={e=>set({...draft,[k]:e.target.value||undefined})}/></label>
      )}</div>
      {!more&&optional.length>0&&<button type="button" className="text-button" onClick={()=>expand(true)}>Show all fields</button>}
      <small>{draft.source}{draft.retrieved?' · Retrieved '+draft.retrieved.slice(0,10):''}</small>
      {missing.length>0&&<p>Missing metadata · {missing.join(', ')}</p>}
      {match&&<p role="status">{match} Check before saving a separate record.</p>}
      {error&&<p role="alert">{error}</p>}
      <div className="rm-row"><button className="button">Save reference</button><button type="button" className="button secondary" onClick={close}>Cancel</button></div>
    </form>
  </AtlasDialog>;
}
