import {useMemo,useState} from 'react';
import {ArrowLeft,Download,Files,Layers,PenLine,Plus,Printer,Search,SlidersHorizontal,Trash2,Wallet} from 'lucide-react';
import {AtlasDialog} from '../shared/AtlasDialog';
import {download} from '@/lib/storage';
import type {Project} from '@/lib/model';
import {detailedBudget,researchPlanSchema,type ResearchPlan} from '@/lib/research-plan';
import {detailedBudgetSchema,type BudgetLine,type Currency} from '@/lib/budget-model';
import {calculateBudget,money} from '@/lib/budget-math';
import {budgetCsv,citation,formula,lineNotes,newLine} from '@/lib/budget-tools';
import {EditCost,Funding,Template,type FormProps} from './BudgetForms';
import {Rules,Scenarios,ScenarioTotals} from './BudgetScenarios';
import {Sources} from './BudgetSources';
import './budget.css';

type Props={projects:Project[];project?:Project;select:(id:string)=>void;back:()=>void;create:()=>void;disabled:boolean;save:(plan:ResearchPlan)=>boolean};
const titles={funding:'Funding settings',add:'Add cost',edit:'Edit cost',remove:'Remove cost?',template:'Use template',compare:'Compare scenarios',rules:'Adjustments',sources:'Find cost evidence'};
function amount(value:bigint|undefined,c:Currency){return value===undefined?'Unknown':money(value,c)}

export default function ResearchBudget({project,projects,select,back,create,disabled,save}:Props){
  return <section className="rb" aria-label="Research Budget">
    <div className="rb-head rb-stack">
      <button className="text-button" onClick={back}><ArrowLeft size={16}/>Toolbar</button>
      <div className="rb-row"><h1>Research Budget</h1>
        {!!projects.length&&<label>Project<select value={project?.id??''} onChange={e=>select(e.target.value)}>
          {!project&&<option disabled value="">Select a project</option>}
          {projects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}
        </select></label>}
        <button className="text-button" disabled={disabled} onClick={create}><Plus size={16}/>Create a project</button>
      </div>
    </div>
    {project?<BudgetPlan project={project} save={save} disabled={disabled}/>:<p>Choose or create a project to plan costs and compare sources.</p>}
  </section>;
}

function BudgetPlan({project,disabled,save}:Pick<Props,'save'|'disabled'>&{project:Project}){
  const plan=project.researchPlan;
  const currency=plan.currency;
  const budget=useMemo(()=>detailedBudget(plan),[plan]);
  const data=useMemo(()=>calculateBudget(budget,currency),[budget,currency]);
  const [dialog,set]=useState<keyof typeof titles>();
  const [line,pick]=useState<BudgetLine>();
  const [error,report]=useState('');
  const [spending,toggle]=useState(false);
  function open(mode?:keyof typeof titles,row?:BudgetLine){
    set(mode);pick(row);report('');
  }
  const commit:FormProps['commit']=(next,c=currency)=>{
    const checked=detailedBudgetSchema.safeParse(next);
    if(!checked.success){
      const issue=checked.error.issues[0];
      report((issue.path.length?'Review '+issue.path.join(' ')+' · ':'')+issue.message);return false;
    }
    const parsed=researchPlanSchema.safeParse({...plan,currency:c,budget:checked.data});
    if(!parsed.success){report('Check your currency, precision and exchange rates. JPY uses whole yen.');return false}
    if(!save(parsed.data)){report('Saving is paused. Resolve the workspace alert before making changes.');return false}
    open();return true;
  };
  const props={budget,currency,commit};
  const total=budget.lines.length?money(data.total,currency):'No costs yet';
  const gap=data.gap;
  const subtotal=data.categories.reduce((a,c)=>a+c.total,0n);
  const hasActual=budget.lines.some(l=>l.actual!==undefined);
  const hasRequested=budget.lines.some(l=>l.requested!==undefined);
  return <div className="rb-plan rb-stack">
    <div className="rb-print"><h1>{project.title}</h1><p>Research budget · {currency} · Prepared {new Date().toLocaleDateString()}</p></div>
    <div className="rb-overview">
      <section><h2>Estimated budget</h2><strong>{total}</strong>
        {data.incomplete?<span>Incomplete · known costs only</span>:gap!==undefined&&budget.lines.length>0?<span>{gap>0n?'Funding gap':gap<0n?'Surplus':'Fully funded'} · {money(gap<0n?-gap:gap,currency)}</span>:<span>Base estimate · {currency}</span>}</section>
      <section><h2>Available funding</h2><strong>{amount(data.available,currency)}</strong>
        <button className="text-button" disabled={disabled} onClick={()=>open('funding')}><Wallet size={16}/>Set funding</button></section>
      <section><h2>Actual expenses</h2><strong>{hasActual?money(data.actual,currency):'Not reported'}</strong>
        {data.actualIncomplete&&<span>{hasActual?'Incomplete':'Record zero for no spending'}</span>}</section>
      <section><h2>Remaining funds</h2><strong>{amount(data.remaining,currency)}</strong>
        {data.remaining!==undefined&&data.remaining<0n&&<span>Over budget</span>}</section>
    </div>
    <div className="rb-row rb-actions">
      <button className="button" disabled={disabled} onClick={()=>open('add',newLine(currency))}><Plus size={17}/>Add cost</button>
      <button className="button secondary" disabled={disabled} onClick={()=>open('template')}><Files size={17}/>Use template</button>
      <button className="button secondary" disabled={disabled||!budget.lines.length} onClick={()=>open('compare')}><Layers size={17}/>Compare scenarios</button>
      <button className="button secondary" disabled={disabled} onClick={()=>open('sources')}><Search size={17}/>Find cost evidence</button>
      <button className="text-button" disabled={disabled} onClick={()=>open('rules')}><SlidersHorizontal size={17}/>Adjustments</button>
    </div>
    <section className="rb-panel">
      <div className="rb-row rb-between"><h2>Itemized costs</h2>
        <div className="rb-row"><button className="text-button" aria-pressed={!spending} onClick={()=>toggle(false)}>Planning</button>
        <button className="text-button" aria-pressed={spending} onClick={()=>toggle(true)}>Spending</button></div></div>
      {!budget.lines.length?<div className="rb-empty">
        <Wallet size={30}/><h3>Start with a cost or a template</h3><p>Leave unpriced items blank. Enter zero only when a cost is confirmed free.</p>
      </div>:<>
      <table className="rb-lines" aria-label={'Itemized expenses in '+currency} data-spending={spending}>
        <thead><tr><th scope="col">Category</th><th scope="col">Item</th><th scope="col">Quantity</th><th scope="col">Unit cost</th>
          <th scope="col">Requested ({currency})</th><th scope="col">Spent ({currency})</th><th scope="col">Estimated total</th><th scope="col">Actions</th></tr></thead>
        <tbody>{data.lines.map(({line:l,total,actual,requested})=><tr key={l.id}>
          <td data-label="Category">{l.category}{l.indirect&&<small>Indirect</small>}</td>
          <th scope="row">{l.name}{l.evidenceId&&<small>Source linked</small>}{l.period&&<small>{l.period}</small>}</th>
          <td data-label="Quantity">{l.quantity} × {l.unit}{l.frequency&&<small>× {l.frequency} per period</small>}{l.duration&&<small>× {l.duration} × {l.durationUnit}</small>}</td>
          <td data-label="Unit cost">{l.unitCost?l.currency+' '+l.unitCost:'Unknown'}{l.currency!==currency&&<small>{l.rate?'× '+l.rate.value+' · '+l.rate.date:'Missing rate'}</small>}</td>
          <td data-label="Requested">{amount(requested,currency)}</td><td data-label="Spent">{amount(actual,currency)}</td>
          <td data-label="Estimated total">{amount(total,currency)}</td>
          <td><div className="rb-row">
            <button className="icon-button" aria-label={'Edit '+l.name} title="Edit cost" disabled={disabled} onClick={()=>open('edit',l)}><PenLine size={16}/></button>
            <button className="icon-button" aria-label={'Find evidence for '+l.name} title="Find evidence" disabled={disabled} onClick={()=>open('sources',l)}><Search size={16}/></button>
            <button className="icon-button" aria-label={'Remove '+l.name} title="Remove" disabled={disabled} onClick={()=>open('remove',l)}><Trash2 size={16}/></button>
          </div></td>
        </tr>)}</tbody>
      </table>
      <div className="rb-summary"><strong>Requested funding · {hasRequested?money(data.requested,currency):'Not reported'}</strong>
        {hasRequested&&data.requestedIncomplete&&<span> · incomplete</span>}</div></>}
    </section>
    {budget.lines.length>0&&<div className="rb-breakdown">
      <section className="rb-panel"><h2>Category breakdown</h2>
        <table aria-label="Category totals before adjustments">
          <thead><tr><th scope="col">Category</th><th scope="col">Subtotal</th></tr></thead>
          <tbody>{data.categories.map(c=><tr key={c.name}><th scope="row">{c.name}
            <meter aria-hidden="true" min="0" max="100" value={subtotal>0n?Number(10000n*c.total/subtotal)/100:0}/></th>
            <td>{money(c.total,currency)}{c.incomplete&&<small>Incomplete</small>}</td></tr>)}</tbody>
        </table>
      </section>
      <section className="rb-panel"><h2>Budget totals</h2>
        {data.rules.map(({rule,base,total,incomplete})=><p key={rule.id}><strong>{rule.name} · {money(total,currency)}</strong>
          <small>{rule.percent}% of {money(base,currency)} · {rule.categories.join(', ')}{incomplete?' · incomplete':''}</small><small>{rule.assumption}</small></p>)}
        <dl>{[['Direct costs',data.direct],['Indirect costs',data.indirect],['Grand total',data.total]].map(([title,value])=>
          <div key={title}><dt>{title}</dt><dd>{money(value as bigint,currency)}</dd></div>)}</dl>
        {data.incomplete&&<small>Incomplete · resolve unknown amounts and missing exchange rates.</small>}
      </section>
    </div>}
    <div className="rb-row rb-actions">
      <button className="button secondary" onClick={()=>download('research-budget.csv',budgetCsv(project.title,budget,currency),'text/csv;charset=utf-8')}><Download size={16}/>Export CSV</button>
      <button className="button secondary" onClick={()=>window.print()}><Printer size={16}/>Print or save PDF</button>
    </div>
    <section className="rb-print">
      <h2>Justifications, sources and assumptions</h2>
      {data.lines.map(({line:l})=><article key={l.id}><h3>{l.name}</h3><p>{formula(l)}</p><p>{l.justification}</p><p>{lineNotes(budget,l)}</p></article>)}
      <h2>Recorded sources</h2>{budget.evidence.map(e=><p key={e.id}>{citation(e)}</p>)}
      <h2>Scenarios</h2><ScenarioTotals budget={budget} currency={currency}/>
    </section>
    {dialog&&<AtlasDialog title={titles[dialog]} sheet onClose={()=>open()}>
      {dialog==='funding'&&<Funding {...props}/>}
      {line&&(dialog==='add'||dialog==='edit')&&<EditCost initial={line} {...props}/>}
      {dialog==='template'&&<Template {...props}/>}
      {dialog==='sources'&&<Sources {...props} project={project} line={line}/>}
      {dialog==='compare'&&<Scenarios {...props}/>}
      {dialog==='rules'&&<Rules {...props}/>}
      {dialog==='remove'&&line&&<><p>Remove {line.name} from all three scenarios? Recorded sources stay in this project.</p>
        <div className="rb-row"><button className="button secondary" data-initial-focus onClick={()=>open()}>Cancel</button>
        <button className="button" onClick={()=>commit({...budget,lines:budget.lines.filter(l=>l.id!==line.id)})}>Confirm removal</button></div></>}
      {error&&<p className="rb-note" role="alert">{error}</p>}
    </AtlasDialog>}
  </div>;
}
