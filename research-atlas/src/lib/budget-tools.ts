import {calculateBudget,decimal,money} from './budget-math';
import {type BudgetLine,type Currency,type BudgetEvidence,type ResearchBudget,assessments,evidenceKinds,usable} from './budget-model';

export const categories=['Personnel','Laboratory','Equipment','Data and technology','Fieldwork and travel','Research communication','Other'];
export const templates:Record<string, [number,string,string][]>={
  'Survey research':[[0,'Enumerators','person'],[5,'Questionnaires','copy'],[3,'Survey platform','license'],[4,'Participant reimbursement','participant'],[4,'Field travel','trip'],[0,'Data entry','hour']],
  'Laboratory research':[[1,'Reagents','kit'],[1,'Consumables','pack'],[1,'Testing service','sample'],[2,'Equipment rental','day'],[4,'Sample transport','trip'],[0,'Laboratory assistance','hour']],
  Fieldwork:[[0,'Field staff','person'],[4,'Transport','trip'],[4,'Accommodation','night'],[4,'Permits','permit'],[4,'Field materials','set']],
  'Computational research':[[3,'Software','license'],[3,'Compute','hour'],[3,'Storage','GB-month'],[3,'Dataset access','dataset'],[0,'Technical support','hour']],
  'Humanities research':[[3,'Books','book'],[3,'Archives','visit'],[5,'Reproduction fees','page'],[4,'Travel','trip'],[0,'Transcription','hour']],
  'Literature-based research':[[3,'Database access','subscription'],[3,'Article access','article'],[3,'Reference materials','item'],[5,'Publication costs','article']],
  'Blank budget':[],
};
export const newLine=(currency:Currency,name='',category=categories[0],unit='item'):BudgetLine=>({
  id:crypto.randomUUID(),name,category,unit,quantity:'1',indirect:false,currency,
});
export function formula(line:BudgetLine){
  return [line.quantity+' '+line.unit,line.frequency&&line.frequency+' occurrences per '+(line.durationUnit||'period'),
    line.duration&&line.duration+' '+line.durationUnit,line.unitCost?line.currency+' '+line.unitCost:'Unknown unit cost',
    line.rate&&line.rate.value+' '+line.rate.to+' per '+line.rate.from].filter(Boolean).join(' × ');
}
export function citation(e:BudgetEvidence){
  return [evidenceKinds[e.kind],e.title,e.amount&&e.currency+' '+e.amount+(e.high?'–'+e.high:'')+(e.unit?' per '+e.unit:''),
    e.date,e.region,e.spec,e.orderSize,e.inclusions,e.study,e.meaning,e.section,e.doi,e.url,
    e.retrieved&&'Retrieved '+e.retrieved,assessments[e.assessment],e.notes,e.limitations].filter(Boolean).join(' · ');
}
export function linkedEvidence(b:ResearchBudget,line:BudgetLine){
  return b.evidence.find(e=>e.id===line.evidenceId);
}
export function lineNotes(b:ResearchBudget,line:BudgetLine){
  const ref=linkedEvidence(b,line);
  return [line.period,line.notes,line.assumption,ref&&citation(ref),
    line.rate&&['Manual rate',line.rate.date,line.rate.source,line.rate.url].filter(Boolean).join(' · ')].filter(Boolean).join(' / ');
}

// Compare only reviewed, single point observations with identical scope. No implicit conversions.
export function observed(records:BudgetEvidence[]){
  if(records.length<2)return;
  const first=records[0];
  const fields=['kind','unit','spec','region','date','currency','study','orderSize','inclusions'] as const;
  if(records.some(e=>!usable(e)||e.kind==='estimate'||e.high||e.assessment!=='comparable'||
    fields.some(k=>!e[k]||e[k]!==first[k])))return;
  const values=records.map(e=>{
    const [n,f='']=e.amount!.split('.');
    return BigInt(n)*100n+BigInt(f.padEnd(2,'0'));
  }).sort((a,b)=>a<b?-1:a>b?1:0);
  const middle=Math.floor(values.length/2);
  const midpoint=values[middle]+values[Math.floor((values.length-1)/2)];
  const factor=first.currency==='JPY'?100n:1n;
  const show=(twice:bigint)=>money((twice+factor)/(2n*factor),first.currency);
  return {low:show(2n*values[0]),high:show(2n*values.at(-1)!),median:show(midpoint)};
}
export function budgetCsv(title:string,b:ResearchBudget,c:Currency){
  const data=calculateBudget(b,c);
  const amount=(n?:bigint)=>n===undefined?'Unknown':decimal(n,c);
  const rows:string[][]=[['Project',title],['Currency',c],['Prepared',new Date().toISOString().slice(0,10)],
    ['Category','Item','Type','Quantity','Unit','Unit cost','Original currency','Frequency','Duration','Duration unit','Total ('+c+')','Requested ('+c+')','Spent ('+c+')','Justification','Source and assumptions','Rate to '+c,'Original requested','Original spent']];
  for(const {line:l,total,requested,actual} of data.lines){
    rows.push([l.category,l.name,l.indirect?'Indirect':'Direct',l.quantity,l.unit,l.unitCost??'Unknown',l.currency,
      l.frequency??'',l.duration??'',l.durationUnit??'',amount(total),amount(requested),amount(actual),l.justification??'',lineNotes(b,l),
      l.rate?.value??'',l.requested??'',l.actual??'']);
  }
  for(const category of data.categories)rows.push(['Subtotal',category.name,amount(category.total),category.incomplete?'Incomplete':'']);
  for(const r of data.rules)rows.push(['Adjustment',r.rule.name,r.rule.percent+'%',amount(r.base),amount(r.total),r.rule.categories.join(' / '),r.rule.assumption,r.incomplete?'Incomplete':'']);
  const state=data.incomplete?'Incomplete':'';
  rows.push(['Direct',amount(data.direct),state],['Indirect',amount(data.indirect),state],['Grand total',amount(data.total),state],
    ['Available',amount(data.available)],['Requested',amount(data.requested),data.requestedIncomplete?'Incomplete':''],
    ['Spent',amount(data.actual),data.actualIncomplete?'Incomplete':''],['Remaining',amount(data.remaining)],['Gap (negative means surplus)',amount(data.gap)]);
  for(const source of b.evidence)rows.push(['Source',citation(source)]);
  for(const scenario of ['low','high'] as const){
    const summary=calculateBudget(b,c,scenario);
    rows.push([scenario,amount(summary.total),summary.incomplete?'Incomplete':'']);
    for(const {line,total} of summary.lines)rows.push([line.name,formula(line),amount(total),lineNotes(b,line)]);
    for(const {rule,total} of summary.rules)rows.push([rule.name,rule.percent+'%',amount(total),rule.assumption]);
  }
  return '\uFEFF'+rows.map(row=>row.map(cell=>{
    const text=cell.replace(/[\p{Cc}]/gu,' ');
    return '"'+(/^[\s\u200b]*[=+\-@＝＋－＠]/u.test(text)?"'":'')+text.replaceAll('"','""')+'"';
  }).join(',')).join('\r\n');
}
