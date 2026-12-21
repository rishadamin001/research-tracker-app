import {z} from 'zod';

export const budgetCurrencies=['BDT','USD','EUR','GBP','INR','CAD','AUD','JPY','CHF'] as const;
const currency=z.enum(budgetCurrencies);
export type Currency=z.infer<typeof currency>;
export const scenarios=['low','base','high'] as const;
export type Scenario=typeof scenarios[number];
const name=z.string().trim().min(1).max(200);
const id=z.string().min(1).max(120);
const note=z.string().trim().max(3000);
const date=z.iso.date();
const url=z.string().trim().max(2048).refine(s=>{
  try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password}catch{return false}
},'Use a full HTTP or HTTPS address without credentials.');
const amount=z.string().regex(/^\d{1,13}(?:\.\d{1,2})?$/,'Enter a nonnegative amount with up to two decimal places.');
const dimension=z.string().regex(/^\d{1,9}(?:\.\d{1,4})?$/).refine(s=>Number(s)>0,'Use a positive quantity.');
const percent=z.string().regex(/^\d{1,3}(?:\.\d{1,4})?$/).refine(s=>Number(s)<=100,'Enter a percentage from 0 to 100.');
function precision(value:string|undefined,c:Currency){return c!=='JPY'||!value||!/\.[0-9]*[1-9]/.test(value)}
export const evidenceKinds={budget:'Published budget',actual:'Reported actual cost',unit:'Published unit cost',award:'Award amount',quote:'Supplier quote',rate:'Institutional rate',procurement:'Public procurement price',estimate:'Your estimate',unknown:'Unknown'} as const;
export const assessments={comparable:'Comparable',partial:'Partially comparable',context:'Context only',insufficient:'Insufficient information'};
const keys=<T extends Record<string,string>>(obj:T)=>Object.keys(obj) as (keyof T & string)[];
export const evidenceSchema=z.object({
  id,title:name,kind:z.enum(keys(evidenceKinds)),assessment:z.enum(keys(assessments)),currency,
  amount:amount.optional(),high:amount.optional(),unit:name.optional(),url:url.optional(),
  doi:z.string().trim().max(300).regex(/^10\.\d{4,9}\/\S+$/i).optional(),date:date.optional(),region:name.optional(),
  study:name.optional(),meaning:note.optional(),section:name.optional(),retrieved:date.optional(),
  notes:note.optional(),limitations:note.optional(),spec:name.optional(),inclusions:name.optional(),orderSize:name.optional(),
}).refine(e=>precision(e.amount,e.currency)&&precision(e.high,e.currency),'Use whole yen for JPY.')
  .refine(e=>!e.high||!!e.amount&&Number(e.high)>=Number(e.amount),'The upper amount must be at least the lower amount.')
  .refine(e=>e.kind!=='unknown'||!e.amount,'Classify a known amount before recording it.');
export type BudgetEvidence=z.infer<typeof evidenceSchema>;
export const unitKinds:BudgetEvidence['kind'][]=['unit','quote','rate','procurement','estimate'];
export function usable(e:BudgetEvidence){
  return !e.url?.startsWith('https://gtr.ukri.org/')&&unitKinds.includes(e.kind)&&!!e.amount&&!!e.unit&&!!e.date&&!!e.region&&
    (e.assessment==='comparable'||e.assessment==='partial')&&!!e.meaning;
}
const rateSchema=z.object({
  from:currency,to:currency,value:z.string().regex(/^\d{1,9}(?:\.\d{1,10})?$/).refine(s=>Number(s)>0),
  date,source:name,url:url.optional(),origin:z.literal('manual'),
});
const scenario=z.object({unitCost:amount.optional(),quantity:dimension.optional(),frequency:dimension.optional(),duration:dimension.optional(),evidenceId:id.optional(),assumption:note.optional()});
export const lineSchema=z.object({
  id,name,category:name,unit:name,indirect:z.boolean(),currency,quantity:dimension,unitCost:amount.optional(),
  frequency:dimension.optional(),duration:dimension.optional(),period:name.optional(),durationUnit:name.optional(),
  justification:note.optional(),notes:note.optional(),requested:amount.optional(),actual:amount.optional(),rate:rateSchema.optional(),
  evidenceId:id.optional(),assumption:note.optional(),low:scenario.optional(),high:scenario.optional(),
  legacyAmount:amount.optional(),
}).refine(l=>[l.actual,l.requested,l.low?.unitCost,l.high?.unitCost].every(a=>precision(a,l.currency))&&
  (precision(l.unitCost,l.currency)||l.legacyAmount===l.unitCost&&l.id.startsWith('legacy-')),'Use whole yen for JPY.')
  .refine(l=>!l.rate||l.rate.from===l.currency&&l.rate.to!==l.currency,'Check the conversion currencies.')
  .refine(l=>!(l.duration||l.low?.duration||l.high?.duration)||!!l.durationUnit,'Name the duration unit, such as month.');
export type BudgetLine=z.infer<typeof lineSchema>;
export const ruleKinds={contingency:'Contingency',indirect:'Indirect costs',overhead:'Institutional overhead',tax:'Tax',discount:'Discount',other:'Other adjustment'};
export const ruleSchema=z.object({id,name,kind:z.enum(keys(ruleKinds)),categories:z.array(name).min(1).max(500),
  percent,low:percent.optional(),high:percent.optional(),assumption:name});
export type RateRule=z.infer<typeof ruleSchema>;
const unique=(rows:{id:string}[])=>new Set(rows.map(r=>r.id)).size===rows.length;
export const detailedBudgetSchema=z.object({
  version:z.literal(2),available:amount.optional(),
  lines:z.array(lineSchema).max(500).refine(unique),rules:z.array(ruleSchema).max(50).refine(unique),
  evidence:z.array(evidenceSchema).max(500).refine(unique),
}).superRefine((budget,ctx)=>{
  const records=new Map(budget.evidence.map(e=>[e.id,e]));
  for(const line of budget.lines){
    for(const part of [line,line.low,line.high]){
      if(!part?.evidenceId)continue;
      const e=records.get(part.evidenceId);
      if(!e||!usable(e)||e.currency!==line.currency||e.unit!==line.unit||!part.unitCost){
        ctx.addIssue({code:'custom',message:'An evidence link must match an eligible unit, amount and currency.'});
      }
    }
  }
  const direct=new Set(budget.lines.filter(l=>!l.indirect).map(l=>l.category));
  const overhead=new Set<string>();
  const discounts=new Map<string,number>();
  for(const rule of budget.rules)for(const category of rule.categories){
    if(!direct.has(category))ctx.addIssue({code:'custom',message:'Update adjustment categories before removing the last direct item.'});
    if(rule.kind==='overhead'||rule.kind==='indirect'){
      if(overhead.has(category))ctx.addIssue({code:'custom',message:'Apply overhead or indirect rates only once to each direct category.'});
      overhead.add(category);
    }
    if(rule.kind==='discount')for(const k of scenarios){
      const key=k+':'+category;
      const total=(discounts.get(key)??0)+Math.round(Number(k==='base'?rule.percent:rule[k]??rule.percent)*10000);
      if(total>1000000)ctx.addIssue({code:'custom',message:'Combined discounts cannot exceed 100%.'});
      discounts.set(key,total);
    }
  }
});
export type ResearchBudget=z.infer<typeof detailedBudgetSchema>;
export const emptyBudget:ResearchBudget={version:2,lines:[],rules:[],evidence:[]};
export function validCurrency(b:ResearchBudget,c:Currency){
  return precision(b.available,c)&&b.lines.every(l=>!l.rate||l.rate.to===c);
}
