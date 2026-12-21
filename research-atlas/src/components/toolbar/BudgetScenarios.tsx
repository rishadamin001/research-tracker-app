import {useState} from 'react';
import {calculateBudget,money} from '@/lib/budget-math';
import {detailedBudgetSchema,ruleKinds,scenarios,usable,type BudgetLine,type RateRule,type ResearchBudget,type Currency} from '@/lib/budget-model';
import {formula,linkedEvidence} from '@/lib/budget-tools';
import {Field,Section,type FormProps} from './BudgetForms';

export function Rules({budget,commit,currency}:FormProps){
  const [draft,set]=useState<RateRule>();
  const direct=[...new Set(budget.lines.filter(l=>!l.indirect).map(l=>l.category))];
  const update=(p:Partial<RateRule>)=>set({...draft!,...p});
  const totals=calculateBudget(budget,currency);
  const fields=['percent','low','high'] as const;
  function save(r:RateRule){
    commit({...budget,rules:[...budget.rules.filter(x=>x.id!==r.id),r]});
  }
  return <div className="rb-stack">
    <p>Rates apply independently to listed direct expenses only. No compounding. Check current funder rules before including a cost.</p>
    {!draft&&<>
      {totals.rules.map(({rule:r,base,total,incomplete})=><div key={r.id} className="rb-note">
        <strong>{r.name} · {money(total,currency)}</strong>
        {r.percent}% of {money(base,currency)}{incomplete?' · incomplete':''} · {r.categories.join(', ')}
        <p>{r.assumption}</p>
        <div className="rb-row"><button className="text-button" onClick={()=>set(r)}>Edit {r.name}</button>
          <button className="text-button" onClick={()=>commit({...budget,rules:budget.rules.filter(x=>x.id!==r.id)})}>Remove {r.name}</button></div>
      </div>)}
      {direct.length?<button className="button" onClick={()=>set({id:crypto.randomUUID(),name:'',kind:'contingency',percent:'',categories:[],assumption:''})}>Add adjustment</button>:<p>Add a direct cost to define an adjustment base.</p>}
    </>}
    {draft&&<form className="rb-stack" onSubmit={e=>{e.preventDefault();save(draft)}}>
      <label>Adjustment type<select value={draft.kind} onChange={e=>update({kind:e.target.value as RateRule['kind']})}>{Object.entries(ruleKinds).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <Field required label="Rule name" value={draft.name} set={name=>update({name})}/>
      <Field required label="Approval or assumption" value={draft.assumption} set={assumption=>update({assumption})}/>
      <div className="rb-fields">{fields.map(k=><Field key={k} number label={k==='percent'?'Base %':k==='low'?'Low %':'High %'} required={k==='percent'} value={draft[k]} placeholder="Use base" set={value=>update({[k]:value||undefined})}/>)}</div>
      <fieldset><legend>Include direct costs from</legend>
        {direct.map(c=><label className="rb-check" key={c}><input type="checkbox" checked={draft.categories.includes(c)} onChange={e=>update({categories:e.target.checked?[...draft.categories,c]:draft.categories.filter(k=>k!==c)})}/>{c}</label>)}
        <small>Excluded · {direct.filter(c=>!draft.categories.includes(c)).join(', ')||'No other categories'} and all indirect expenses</small>
      </fieldset>
      <button className="button" disabled={!draft.categories.length}>Save adjustment</button>
    </form>}
    <Section title="Funder guidance">
      <p>Confirm the call, eligible categories and dates with your institution. No rate is preapproved.</p>
      {[
        ['Bangladesh UGC','https://www.ugc.gov.bd/service-details/research-projects'],
        ['ICSETEP R&D grants','https://icsetep.ugc.gov.bd/research-and-development-grant/'],
        ['BMRC application forms','https://www.bmrcbd.org/application_form.php'],
        ['NIH budget guidance','https://grants.nih.gov/grants-process/write-application/advice-on-application-sections/develop-your-budget'],
        ['NSF proposal budgets','https://www.nsf.gov/funding/proposal-budget'],
      ].map(([title,url])=><a key={url} href={url} target="_blank" rel="noreferrer">{title} ↗</a>)}
    </Section>
  </div>;
}

export function ScenarioTotals({budget,currency}:{budget:ResearchBudget;currency:Currency}){
  const base=calculateBudget(budget,currency);
  return <div className="rb-scenarios">{scenarios.map(k=>{
    const data=k==='base'?base:calculateBudget(budget,currency,k);
    const delta=data.total-base.total;
    return <section key={k}><h3>{{low:'Low estimate',base:'Base estimate',high:'High estimate'}[k]}</h3>
      <strong>{money(data.total,currency)}</strong>
      {data.incomplete?<small>Incomplete · known costs only</small>:k!=='base'&&!base.incomplete&&<small>{delta>0?'+':''}{money(delta,currency)} vs base</small>}
      {k!=='base'&&data.lines.map(({line,total},i)=>{
        const source=linkedEvidence(budget,line);
        const original=base.lines[i];
        if(!original.line[k])return null;
        return <p key={line.id}>{line.name} · {formula(line)} {source?.title} · {total===undefined||original.total===undefined?'Incomplete':money(total-original.total,currency)+' change'} {line.assumption}</p>;
      })}
      {data.rules.map(({rule:r,base:amount,total})=><p key={r.id}>{r.name} · {r.percent}% of {money(amount,currency)} = {money(total,currency)}</p>)}
    </section>;
  })}</div>;
}

export function Scenarios({budget,currency,commit}:FormProps){
  const [draft,change]=useState(budget);
  const [id,choose]=useState(budget.lines[0]?.id);
  const line=draft.lines.find(l=>l.id===id);
  const preview=detailedBudgetSchema.safeParse(draft);
  function edit(p:Partial<BudgetLine>){
    change({...draft,lines:draft.lines.map(l=>l.id===id?{...l,...p}:l)});
  }
  function save(){
    if(!line)return;
    commit(draft);
  }
  return <div className="rb-stack">
    <p>Base uses your saved costs. Blank values follow the base. Set percentage differences under Adjustments.</p>
    {preview.success?<ScenarioTotals budget={preview.data} currency={currency}/>:<p role="alert">Check your quantities, source and currency before comparing.</p>}
    {line&&<><label>Cost to adjust<select value={id} onChange={e=>choose(e.target.value)}>{draft.lines.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
      <strong>Base · {formula(line)}</strong>
      <div className="rb-fields">{(['low','high'] as const).map(k=>{
        const v=line[k]??{};
        const options=budget.evidence.filter(e=>usable(e)&&e.currency===line.currency&&e.unit===line.unit);
        const patch=(p:typeof v)=>edit({[k]:{...v,...p}});
        return <fieldset key={k} className="rb-stack"><legend>{k==='low'?'Low estimate':'High estimate'}</legend>
          {options.length>0&&<label>Source<select value={v.evidenceId??''} onChange={event=>{
            const e=options.find(o=>o.id===event.target.value);
            patch({evidenceId:e?.id,unitCost:e?.amount});
          }}><option value="">Base or manual</option>{options.map(e=><option key={e.id} value={e.id}>{e.title} · {e.amount} {e.currency}</option>)}</select></label>}
          {v.evidenceId&&<small>{budget.evidence.filter(e=>e.id===v.evidenceId).map(e=>[e.title,e.amount,e.currency,'per '+e.unit,e.date,e.region,e.notes,e.limitations].filter(Boolean).join(' · '))}</small>}
          {(['quantity','unitCost','frequency','duration'] as const).map((key,i)=>
            key==='duration'&&!line.durationUnit?null:<Field key={key} number label={['Quantity','Unit cost ('+line.currency+')','Occurrences','Duration ('+line.durationUnit+')'][i]} value={v[key]} placeholder={line[key]||'Use base'} set={s=>patch({[key]:s||undefined})}/>
          )}
          <Field label="Assumption" value={v.assumption} set={s=>patch({assumption:s})}/>
          <button type="button" className="text-button" onClick={()=>edit({[k]:undefined})}>Reset to base</button>
        </fieldset>;
      })}</div>

      <button className="button" onClick={save}>Save scenarios</button>
    </>}
  </div>;
}
