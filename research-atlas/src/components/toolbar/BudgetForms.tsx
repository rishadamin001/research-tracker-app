import {useState,type ReactNode} from 'react';
import {Trash2} from 'lucide-react';
import {budgetCurrencies,emptyBudget,lineSchema,type BudgetLine,type Currency,type ResearchBudget} from '@/lib/budget-model';
import {calculateBudget,money} from '@/lib/budget-math';
import {categories,formula,linkedEvidence,newLine,templates} from '@/lib/budget-tools';

export function Field({label,value,set,number=false,required=false,placeholder,date=false,limit=200,disabled=false}:{
  label:string;value?:string;set:(s:string)=>void;number?:boolean;required?:boolean;placeholder?:string;date?:boolean;limit?:number;disabled?:boolean;
}){
  return <label>{label}<input type={date?'date':'text'} inputMode={number?'decimal':undefined} value={value??''}
    disabled={disabled} maxLength={limit} required={required} placeholder={placeholder} onChange={e=>set(e.target.value)}/></label>;
}
export function CurrencySelect({value,set,label='Currency',disabled=false}:{value:Currency;set:(c:Currency)=>void;label?:string;disabled?:boolean}){
  return <label>{label}<select value={value} disabled={disabled} onChange={e=>set(e.target.value as Currency)}>
    {budgetCurrencies.map(c=><option key={c}>{c}</option>)}
  </select></label>;
}
export function Section({title,children,initial=false}:{title:string;children:ReactNode;initial?:boolean}){
  const [open,set]=useState(initial);
  return <div className="rb-section"><button type="button" className="rb-disclose" aria-expanded={open} onClick={()=>set(!open)}>
    {title}<span aria-hidden="true">{open?'−':'+'}</span></button>
    {open&&<div className="rb-stack">{children}</div>}
  </div>;
}
export type FormProps={budget:ResearchBudget;currency:Currency;commit:(b:ResearchBudget,c?:Currency)=>boolean};
export function Funding({budget,currency,commit}:FormProps){
  const [available,set]=useState(budget.available??'');
  const [target,change]=useState(currency);
  return <form className="rb-stack" onSubmit={e=>{e.preventDefault();commit({...budget,available:available.trim()||undefined},target)}}>
    <CurrencySelect value={target} set={change} label="Budget currency" disabled={!!(budget.lines.length||budget.available)}/>
    {(budget.lines.length>0||budget.available)&&<small>The reporting currency stays fixed once costs or funding are recorded. Add foreign costs with dated exchange rates.</small>}
    <Field number label={'Available funding ('+target+')'} value={available} set={set} placeholder="Not yet confirmed"/>
    <button className="button">Save funding</button>
  </form>;
}

function RateFields({line:l,currency,patch}:{line:BudgetLine;currency:Currency;patch:(p:Partial<BudgetLine>)=>void}){
  const rate=l.rate??{from:l.currency,to:currency,value:'',date:'',source:'',origin:'manual'};
  return <fieldset className="rb-stack"><legend>Manual exchange rate</legend>
    <Field number label={'1 '+l.currency+' in '+currency} value={rate.value} set={value=>patch({rate:{...rate,value}})}/>
    <div className="rb-fields">
      <Field date label="Rate date" value={rate.date} set={date=>patch({rate:{...rate,date}})}/>
      <Field label="Rate source" value={rate.source} set={source=>patch({rate:{...rate,source}})}/>
    </div>
    <Field label="Rate source URL" value={rate.url} limit={2048} set={url=>patch({rate:{...rate,url:url||undefined}})}/>
    <small>Check the applicable transaction rate. <a href="https://www.bb.org.bd/en/index.php/econdata/exchangerate" target="_blank" rel="noreferrer">Bangladesh Bank rates</a></small>
    {l.rate?<button type="button" className="text-button" onClick={()=>patch({rate:undefined})}>Clear rate</button>:<p>Missing rate · totals will be incomplete.</p>}
  </fieldset>;
}
export function lineTotal(line:BudgetLine,currency:Currency){
  const checked=lineSchema.safeParse(line);
  if(!checked.success)return;
  return calculateBudget({...emptyBudget,lines:[checked.data]},currency).lines[0].total;
}
export function PricePreview({line,currency}:{line:BudgetLine;currency:Currency}){
  const value=lineTotal(line,currency);
  return <div className="rb-note" role="status">{formula(line)}<strong>{value===undefined?'Incomplete estimate':money(value,currency)}</strong></div>;
}
export function EditCost({budget,currency,initial,commit,fromSource=false}:FormProps&{initial:BudgetLine;fromSource?:boolean}){
  const [line,set]=useState(initial);
  const [error,report]=useState('');
  const patch=(p:Partial<BudgetLine>)=>{set({...line,...p});report('')};
  const field=(k:'quantity'|'name'|'unit'|'category'|'duration'|'frequency'|'unitCost'|'durationUnit'|'period'|'actual'|'requested',label:string,number=false,required=false)=>
    <Field label={label} number={number} value={line[k]} set={s=>patch({[k]:required?s:s.trim()||undefined})} required={required} placeholder={k==='unitCost'?'Unknown':undefined}/>;
  const evidence=linkedEvidence(budget,line);
  const locked=!!(evidence||line.low||line.high);
  function submit(){
    const value=lineSchema.safeParse(line);
    if(!value.success){
      const issue=value.error.issues[0];
      report((issue.path.length?'Check '+issue.path.join(' ')+' · ':'')+(issue.code==='invalid_format'?'Use a valid value. Prices allow two decimals, quantities four and rates ten.':issue.message));return;
    }
    const existing=budget.lines.some(l=>l.id===line.id);
    commit({...budget,lines:existing?budget.lines.map(l=>l.id===line.id?value.data:l):[...budget.lines,value.data]});
  }
  const amount=lineTotal(line,currency);
  return <form className="rb-stack" onSubmit={e=>{e.preventDefault();submit()}}>
    {field('name','Item name',false,true)}
    <label>Category<input list="cost-categories" maxLength={200} required value={line.category} onChange={e=>patch({category:e.target.value})}/></label>
    <datalist id="cost-categories">{[...new Set([...categories,...budget.lines.map(l=>l.category)])].map(c=><option value={c} key={c}/>)}</datalist>
    <div className="rb-fields">
      {field('quantity','Quantity',true,true)}
      <Field label="Unit" value={line.unit} required disabled={locked} set={unit=>{if(!locked)patch({unit})}}/>
      {field('unitCost','Unit cost',true)}
      <CurrencySelect value={line.currency} disabled={locked||!!line.actual||!!line.requested} set={c=>patch({currency:c,rate:undefined})}/>
    </div>
    {evidence&&<p>Linked to {evidence.title}. Changes affect this estimate only.</p>}
    {locked&&<small>Unit and currency are fixed for evidence or scenario comparisons.</small>}
    {evidence&&!fromSource&&<button type="button" className="text-button" onClick={()=>patch({evidenceId:undefined,assumption:undefined})}>Unlink source</button>}
    {line.legacyAmount&&line.currency==='JPY'&&Number(line.unitCost)%1!==0&&<p>Original fractional yen preserved. Reporting rounds to whole yen.</p>}
    {line.currency!==currency&&<RateFields line={line} currency={currency} patch={patch}/>}
    <Section title="Repetition and period" initial={!!(line.duration||line.frequency||line.period||line.durationUnit)}>
      <p>Use quantity for the number of units. Add occurrences per period or a duration only when the price repeats.</p>
      <div className="rb-fields">{field('frequency','Occurrences per period',true)}{field('duration','Number of periods',true)}
        {field('durationUnit','Period unit (e.g. month)')}{field('period','Budget period')}</div>
    </Section>
    <PricePreview line={line} currency={currency}/>
    <label className="rb-check"><input type="checkbox" checked={line.indirect} onChange={e=>patch({indirect:e.target.checked})}/>Indirect expense · excluded from rate calculations</label>
    <Section title="Funding and spending" initial={!!(line.actual||line.requested)}>
      <small>Whole line amounts in {line.currency}. Leave unreported values blank. Zero means none.</small>
      <div className="rb-fields">{field('requested','Requested amount',true)}{field('actual','Actual expenditure',true)}</div>
    </Section>
    <Section title="Justification and notes" initial={!!(line.justification||line.notes||evidence)}>
      <label>Justification<textarea rows={3} maxLength={3000} placeholder="Why is this needed?" value={line.justification??''} onChange={e=>patch({justification:e.target.value})}/></label>
      <button type="button" className="text-button" disabled={amount===undefined||!line.name.trim()} onClick={()=>patch({justification:((line.justification?line.justification+' ':'')+line.name+' costs '+money(amount!,currency)+' based on '+formula(line)+(evidence?' from '+evidence.title:'')+'.').trim()})}>Append calculation</button>
      <label>Notes<textarea maxLength={3000} value={line.notes??''} onChange={e=>patch({notes:e.target.value})}/></label>
      {evidence&&<Field label="Assumptions" limit={3000} value={line.assumption} set={assumption=>patch({assumption})}/>}
    </Section>
    {error&&<p role="alert">{error}</p>}
    <button className="button">{fromSource?'Confirm estimate':'Save cost'}</button>
  </form>;
}

export function Template({budget,currency,commit}:FormProps){
  const make=(key:string)=>templates[key].map(([i,title,unit])=>newLine(currency,title,categories[i],unit));
  const [template,choose]=useState('Survey research');
  const [lines,set]=useState(()=>make('Survey research'));
  return <form className="rb-stack" onSubmit={e=>{e.preventDefault();commit({...budget,lines:[...budget.lines,...lines]})}}>
    <label>Starter template<select value={template} onChange={e=>{choose(e.target.value);set(make(e.target.value))}}>
      {Object.keys(templates).map(t=><option key={t}>{t}</option>)}
    </select></label>
    <small>Review each unit and category. Prices stay unknown. New items are added alongside existing costs.</small>
    {lines.map((l,i)=>{
      const change=(p:Partial<BudgetLine>)=>set(lines.map(row=>row.id===l.id?{...row,...p}:row));
      return <fieldset key={l.id} className="rb-stack"><legend>Item {i+1}</legend>
        <Field label="Item name" required value={l.name} set={name=>change({name})}/>
        <div className="rb-fields">
          <Field label="Category" required value={l.category} set={category=>change({category})}/>
          <Field label="Unit" required value={l.unit} set={unit=>change({unit})}/>
        </div>
        <button type="button" className="text-button" onClick={()=>set(lines.filter(x=>x.id!==l.id))}><Trash2 size={15}/>Remove {l.name||'row'}</button>
      </fieldset>;
    })}
    <div className="rb-row"><button type="button" className="button secondary" onClick={()=>set([...lines,newLine(currency)])}>Add row</button>
      <button disabled={!lines.length} className="button">Add {lines.length} items</button></div>
  </form>;
}
