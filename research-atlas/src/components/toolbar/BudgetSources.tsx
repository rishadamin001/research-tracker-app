import {useLayoutEffect,useRef,useState} from 'react';
import type {Project} from '@/lib/model';
import {assessments,evidenceKinds,evidenceSchema,usable,type BudgetEvidence,type BudgetLine} from '@/lib/budget-model';
import {citation,newLine,observed} from '@/lib/budget-tools';
import {CostDiscovery} from './CostDiscovery';
import {EditCost,Field,CurrencySelect,Section,type FormProps} from './BudgetForms';

const day=()=>new Date().toISOString().slice(0,10);
const fields={unit:'Unit',spec:'Item specification',region:'Country or region',orderSize:'Order size',inclusions:'Taxes and inclusions',study:'Method or study type',section:'Page, section or table',doi:'DOI',url:'Source URL'};
function RecordSource({seed,save,cancel}:{seed:BudgetEvidence;save:(e:BudgetEvidence)=>void;cancel:()=>void}){
  const [draft,set]=useState(seed);
  const [error,report]=useState('');
  const patch=(p:Partial<BudgetEvidence>)=>set({...draft,...p});
  const award=seed.kind==='award'||seed.url?.startsWith('https://gtr.ukri.org/')===true;
  return <form className="rb-stack" onSubmit={e=>{
    e.preventDefault();
    const parsed=evidenceSchema.safeParse(draft);
    if(parsed.success)save(parsed.data);
    else{
      const issue=parsed.error.issues[0];
      report(issue.path.length?'Review '+issue.path.join(' ')+'. Enter a valid value.':issue.message);
    }
  }}>
    <label>Evidence type<select value={draft.kind} disabled={award} onChange={e=>patch({kind:e.target.value as BudgetEvidence['kind']})}>
      {Object.entries(evidenceKinds).map(([k,v])=><option key={k} value={k}>{v}</option>)}
    </select></label>
    <Field label="Source title" required value={draft.title} set={title=>patch({title})}/>
    <label>What the amount represents<textarea maxLength={3000} value={draft.meaning??''} onChange={e=>patch({meaning:e.target.value})}/></label>
    <div className="rb-fields">
      <Field number label="Amount" value={draft.amount} set={s=>patch({amount:s||undefined})}/>
      <CurrencySelect value={draft.currency} set={currency=>patch({currency})}/>
      <Field number label="Upper amount (range only)" value={draft.high} set={s=>patch({high:s||undefined})}/>
      <Field date label="Source date" value={draft.date} set={s=>patch({date:s||undefined})}/>
      {(Object.keys(fields) as (keyof typeof fields)[]).map(k=>
        <Field key={k} label={fields[k]} value={draft[k]} limit={k==='url'?2048:k==='doi'?300:200} set={v=>patch({[k]:v||undefined})}/>
      )}
      <Field date label="Retrieval date" value={draft.retrieved} set={s=>patch({retrieved:s||undefined})}/>
    </div>
    <label>Comparability<select value={draft.assessment} disabled={award} onChange={e=>patch({assessment:e.target.value as BudgetEvidence['assessment']})}>
      {Object.entries(assessments).map(([key,v])=><option key={key} value={key}>{v}</option>)}
    </select></label>
    <label>Comparability notes<textarea maxLength={3000} value={draft.notes??''} onChange={e=>patch({notes:e.target.value})}/></label>
    <label>Limitations<textarea maxLength={3000} value={draft.limitations??''} onChange={e=>patch({limitations:e.target.value})}/></label>
    <small>{award?'Funding context only. Awards cannot be applied as prices.':'To use a unit price, record what it covers, the unit, region, date, amount and comparability. Study totals remain context only.'}</small>
    {error&&<p role="alert">{error}</p>}
    <div className="rb-row"><button className="button">Save source</button><button type="button" className="button secondary" onClick={cancel}>Cancel</button></div>
  </form>;
}

function Application({e,line,cancel,...props}:FormProps&{e:BudgetEvidence;line?:BudgetLine;cancel:()=>void}){
  const same=!!line&&line.unit===e.unit&&line.currency===e.currency;
  const [target,choose]=useState(same?line.id:'');
  const current=props.budget.lines.find(l=>l.id===target);
  const initial={...(current??newLine(e.currency,e.spec??'',line?.category??'Other',e.unit)),unitCost:e.amount,
    evidenceId:e.id,assumption:e.notes};
  return <div className="rb-stack">
    <div className="rb-note"><strong>{e.title}</strong>{citation({...e,notes:undefined,limitations:undefined}).replace(e.title+' · ','')}
      <p>Limitations · {e.limitations||'None recorded. Check date, specifications and tax.'}</p>
      <p>Assumptions · {e.notes||'Review comparability before applying.'}</p></div>
    <label>Apply to<select value={target} onChange={event=>choose(event.target.value)}>
      <option value="">New cost</option>{props.budget.lines.filter(l=>l.unit===e.unit&&l.currency===e.currency).map(l=><option key={l.id} value={l.id}>{l.name} · {l.unitCost??'Unknown'} {l.currency}</option>)}
    </select></label>
    <small>Only matching units and currencies can replace a unit cost. The original source is preserved.{e.high?' The proposal starts at the lower bound of the range.':''}</small>
    <EditCost {...props} key={target} initial={initial} fromSource/>
    <button className="text-button" onClick={cancel}>Back to evidence</button>
  </div>;
}

export function Sources({project,line,...props}:FormProps&{project:Project;line?:BudgetLine}){
  const {budget,currency,commit}=props;
  const [draft,edit]=useState<BudgetEvidence>();
  const [using,apply]=useState<BudgetEvidence>();
  const root=useRef<HTMLHeadingElement>(null);
  useLayoutEffect(()=>{
    const heading=root.current;
    if(!heading)return;
    heading.closest('dialog')?.scrollTo(0,0);
    heading.focus({preventScroll:true});
  },[draft,using]);
  const [selection,select]=useState<string[]>([]);
  const [remove,ask]=useState('');
  const records=budget.evidence;
  function record(seed:Partial<BudgetEvidence>){
    edit({title:'',kind:'unknown',currency:line?.currency??currency,assessment:'insufficient',retrieved:day(),
      unit:line?.unit,spec:line?.name,...seed,id:crypto.randomUUID()});
  }
  const report=observed(records.filter(e=>selection.includes(e.id)));
  function related(e:BudgetEvidence){
    return budget.lines.some(l=>l.evidenceId===e.id||l.low?.evidenceId===e.id||l.high?.evidenceId===e.id);
  }
  if(using)return <><h3 tabIndex={-1} ref={root}>Review estimate</h3><Application {...props} e={using} line={line} cancel={()=>apply(undefined)}/></>;
  if(draft)return <><h3 tabIndex={-1} ref={root}>Record a source</h3><RecordSource seed={draft} cancel={()=>edit(undefined)} save={source=>commit({...budget,evidence:[source,...records.filter(e=>e.id!==source.id)]})}/></>;
  const matched=records.filter(e=>usable(e)&&e.assessment==='comparable'&&(!line||line.unit===e.unit&&line.name===e.spec));
  return <div className="rb-stack">
    <CostDiscovery project={project} line={line} record={record}/>
    {!matched.length&&<div className="rb-note"><strong>No reliable comparable cost was found.</strong>
      <p>Check official sources or record a quote. Leave the unit cost blank to keep it unknown.</p></div>}
    <div className="rb-row">
      <button className="button secondary" onClick={()=>record({kind:'quote'})}>Add a supplier quote</button>
      <button className="button secondary" onClick={()=>record({kind:'rate'})}>Add an institutional rate</button>
      <button className="button secondary" onClick={()=>record({kind:'estimate'})}>Enter my estimate</button>
      <button className="text-button" onClick={()=>record({})}>Record another source</button>
    </div>
    {records.length>0&&<>
      <h3>Recorded evidence</h3>
      <small>Compare single prices with the same specification, type, unit, order size, location, date, currency, inclusions and method. Review the original sources.</small>
      {selection.length>1&&<div role="status" className="rb-note">{report?<><strong>Observed range · {report.low} – {report.high}</strong>Median · {report.median} · selected sources only</>:'Insufficient or incompatible evidence. Compare matching observations only.'}</div>}
      {records.map(e=><article key={e.id} className="rb-source">
        <strong>{e.title}</strong><p>{evidenceKinds[e.kind]} · {assessments[e.assessment]} · {e.amount?e.currency+' '+e.amount+(e.high?'–'+e.high:'')+(e.unit?' / '+e.unit:''):'No amount'}</p>
        <Section title="Source details"><p>{citation(e)}</p></Section>
        {usable(e)&&<div className="rb-row">
          <label className="rb-check"><input type="checkbox" checked={selection.includes(e.id)} onChange={event=>select(event.target.checked?[...selection,e.id]:selection.filter(id=>id!==e.id))}/>Compare {e.title}</label>
          <button className="button" onClick={()=>apply(e)}>Use as an estimate</button>
        </div>}
        {!related(e)?<div className="rb-row">
          <button className="text-button" onClick={()=>edit(e)}>Edit source</button>
          {remove===e.id?<button className="text-button" onClick={()=>commit({...budget,evidence:records.filter(r=>r.id!==e.id)})}>Confirm source removal</button>:
            <button className="text-button" onClick={()=>ask(e.id)}>Remove source</button>}
        </div>:<small>Linked source · original retained</small>}
      </article>)}
    </>}
  </div>;
}
