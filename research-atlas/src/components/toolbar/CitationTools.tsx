import {useMemo,useState} from 'react';
import {Copy, Download} from 'lucide-react';
import {AtlasDialog} from '../shared/AtlasDialog';
import {formatReferences,referenceStyles,type ReferenceOptions,canFormatNarrative} from '@/lib/reference-csl';
import {serializeReferences} from '@/lib/manager-exchange';
import {download} from '@/lib/storage';
import type {Reference} from '@/lib/reference-manager';
import {formats} from './ImportReferences';

const demo:Reference={id:'demo',authors:[{given:'Mira',family:'Rahman'}],title:'Learning in shared study spaces',type:'book',publisher:'Sample Press',date:'2025',source:'Demonstration'};
const questions=[
  ['What is an in-text citation?','A short marker beside a claim that points readers to its source.'],
  ['What is a bibliography?','An organized list with the full details needed to find each source. A reference list usually includes only the sources you cited.'],
  ['When do I need a page number?','Give the page for a direct quotation when available. Check your style guide for paraphrases. Use a section or other locator for unpaginated material.'],
  ['What is a DOI?','A persistent identifier for a publication or dataset. Use the DOI from the publisher to look up its record.'],
  ['What is a citation style?','A set of rules for names, dates, punctuation and the order of entries. Choose the style required by your venue.'],
  ['Author–date or numeric?','Author–date shows who wrote the work and when. Numeric styles point to numbered entries, often in the order of first citation.'],
];
export function LearnCitations({close}:{close:()=>void}){
  return <AtlasDialog title="Understand citations" onClose={close} sheet><div className="rm-form">
    {questions.map(([q,a])=><div key={q}><h3>{q}</h3><p>{a}</p></div>)}
  </div></AtlasDialog>;
}
export function StylePicker({style,choose,close}:{style:string;choose:(id:string)=>void;close:()=>void}){
  const [q,set]=useState('');
  const found=referenceStyles.filter(s=>(s.name+' '+s.description).toLowerCase().includes(q.trim().toLowerCase()));
  return <AtlasDialog title="Citation style" sheet onClose={close}>
    <div className="rm-form"><label>Search styles<input data-initial-focus type="search" value={q} onChange={e=>set(e.target.value)}/></label>
      {found.map(s=><button key={s.id} className="rm-item" aria-pressed={style===s.id} onClick={()=>{choose(s.id);close()}}>
        <strong>{s.name}</strong><small>{s.description}</small>
      </button>)}
      {!found.length&&<p>No matching styles. Try an abbreviation.</p>}
    </div>
  </AtlasDialog>;
}

function render(style:string,items:Reference[],options:ReferenceOptions={},narrative=false){
  if(!items.length||items.some(i=>!i.title))return;
  try{return formatReferences(style,items,options,narrative?'narrative':'parenthetical')}
  catch{return}
}

export function Comparison({item,style,close}:{item?:Reference;style:string;close:()=>void}){
  const [sample,setSample]=useState(!item);
  const [styles,set]=useState([style,style==='ieee'?'apa':'ieee']);
  const source=sample?demo:item!;
  return <AtlasDialog title="Style comparison" onClose={close} sheet>
    <div className="rm-form">
      {item&&<label className="rm-check"><input type="checkbox" checked={sample} onChange={e=>setSample(e.target.checked)}/>Use demonstration metadata</label>}
      <p>{sample?'Demonstration only · fictional book · page 24':'Current reference'} · {source.title}</p>
      <div className="rm-compare">{styles.map((id,i)=>{
        const result=render(id,[source],sample?{demo:{locator:'24',label:'page'}}:{});
        return <section key={i}><label>Style {i+1}<select value={id} onChange={e=>set(styles.map((s,j)=>i===j?e.target.value:s))}>
          {referenceStyles.map(s=><option key={s.id} value={s.id} disabled={s.id!==id&&styles.includes(s.id)}>{s.name}</option>)}
        </select></label>
        <p>{referenceStyles.find(s=>s.id===id)?.description}</p>
        {result?<><strong>{result.citation}</strong><p className="rm-output">{result.bibliography}</p></>:<p>Check the source details to format this record.</p>}
        </section>;
      })}</div>
      <button className="button secondary" onClick={()=>set(styles.length===3?styles.slice(0,2):[...styles,referenceStyles.find(s=>!styles.includes(s.id))!.id])}>{styles.length===3?'Remove third style':'Add third style'}</button>
    </div>
  </AtlasDialog>;
}
async function copy(text:string,html:string){
  if(typeof ClipboardItem!=='undefined'&&navigator.clipboard?.write){
    try{
      await navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([text],{type:'text/plain'}),'text/html':new Blob([html],{type:'text/html'})})]);
      return 'Copied with formatting.';
    }catch{ /* Some browsers only permit plain text. */ }
  }
  try{await navigator.clipboard.writeText(text);return 'Copied as plain text.'}
  catch{return 'Clipboard unavailable. Select the preview to copy it manually.'}
}
type Props={style:string;items:Reference[];options:ReferenceOptions;narrative:boolean};
export function Preview({style,items,options,narrative,setOptions,setMode,compare}:Props&{
  setOptions:(next:ReferenceOptions)=>void;setMode:(next:boolean)=>void;compare:()=>void;
}){
  const [message,say]=useState('');
  const available=canFormatNarrative(style,items,options);
  const preview=useMemo(()=>render(style,items,options,narrative&&available),[style,items,options,narrative,available]);
  return <>
    <h2>Standalone citation preview</h2>
    {available&&<label className="rm-check"><input type="checkbox" checked={narrative} onChange={e=>setMode(e.target.checked)}/>Narrative wording</label>}
    {preview?<><div className="rm-output" aria-label="Citation">{preview.citation}</div>
      <button className="text-button" onClick={async()=>say(await copy(preview.citation,preview.citationHtml))}><Copy size={15}/> Copy citation</button>
      <h3>Bibliography</h3><div className="rm-output" aria-label="Bibliography entries">{preview.bibliography}</div>
      <button className="text-button" onClick={async()=>say(await copy(preview.bibliography,preview.bibliographyHtml))}><Copy size={15}/> Copy bibliography</button>
      <span role="status">{message}</span></>:<p>{items.length?'Review missing or invalid details before formatting.':'Choose a reference to see your citation.'}</p>}
    <button className="button secondary" onClick={compare}>Compare styles</button>
    {items.length>0&&<><h3>Citation builder</h3><small>Check sources in citation order. Locator and wording support varies by style.</small></>}
    {items.map((item,i)=>{
      const fields=options[item.id]??{};
      const change=(value:ReferenceOptions[string])=>setOptions({...options,[item.id]:{...fields,...value}});
      return <fieldset key={item.id}><legend>{i+1}. {item.title}</legend><div className="rm-fields">
        <label>Locator<select value={fields.label??'page'} onChange={e=>change({label:e.target.value as typeof fields.label})}>
          <option value="page">Page</option><option value="chapter">Chapter</option><option value="section">Section</option>
        </select></label>
        <label>Number or range<input maxLength={120} value={fields.locator??''} onChange={e=>change({locator:e.target.value})}/></label>
        <label>Prefix<input maxLength={180} value={fields.prefix??''} onChange={e=>change({prefix:e.target.value})}/></label>
        <label>Suffix<input maxLength={180} value={fields.suffix??''} onChange={e=>change({suffix:e.target.value})}/></label>
      </div></fieldset>;
    })}
    <small>Document order, surrounding wording and previous citations can change numbering, author–year labels and notes. Review in context. Copies do not update your manuscript.</small>
  </>;
}

export function ExportReferences({style,items,options,narrative,all,close}:Props&{all:Reference[];close:()=>void}){
  const [scope,set]=useState(false);
  const [error,report]=useState('');
  const source=scope?all:items;
  function save(format:keyof typeof formats|'citation'|'bibliography'){
    try{
      if(format==='citation'||format==='bibliography'){
        const output=render(style,source,scope?{}:options,!scope&&narrative&&canFormatNarrative(style,items,options));
        if(!output)throw Error('Check titles and metadata before formatting this selection.');
        download(format+'-'+style+'.txt',output[format],'text/plain;charset=utf-8');
      }else{
        const ext={ris:'ris',csl:'json',bibtex:'bib'}[format];
        download('references.'+ext,serializeReferences(source,format),format==='csl'?'application/json':'text/plain;charset=utf-8');
      }
      report('');
    }catch(e){report(e instanceof Error?e.message:'Check the reference details before exporting.')}
  }
  return <AtlasDialog title="Export references" onClose={close} sheet>
    <div className="rm-form"><label>Export scope<select value={scope?'all':'selected'} onChange={e=>set(e.target.value==='all')}>
      <option value="selected">Current selection ({items.length})</option><option value="all">Full collection ({all.length})</option>
    </select></label>
    <div className="rm-row">{([...Object.keys(formats) as (keyof typeof formats)[],'citation','bibliography'] as const).map(f=>
      <button className="button secondary" key={f} disabled={!source.length} onClick={()=>save(f)}><Download size={16}/>{f==='citation'?'Formatted citation':f==='bibliography'?'Formatted bibliography':formats[f]}</button>
    )}</div>
    {error&&<p role="alert">{error}</p>}</div>
  </AtlasDialog>;
}
