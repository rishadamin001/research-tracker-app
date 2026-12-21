import test from 'node:test';
import assert from 'node:assert/strict';
import {budgetCsv,newLine,observed,templates} from '../src/lib/budget-tools';
import {detailedBudgetSchema,emptyBudget,evidenceSchema,lineSchema,usable,type BudgetEvidence} from '../src/lib/budget-model';
import {calculateBudget} from '../src/lib/budget-math';
import {detailedBudget,researchPlanSchema} from '../src/lib/research-plan';

const quote:BudgetEvidence={id:'a',kind:'quote',title:'Fixture only',currency:'BDT',date:'2026-02-08',unit:'copy',amount:'120',assessment:'comparable',
  spec:'A4 print',region:'Dhaka',orderSize:'100',inclusions:'Tax included',study:'Survey',meaning:'One printed survey'};

test('legacy values promote once in stable order without mutating their backed-up form',()=>{
  const plan=researchPlanSchema.parse({currency:'GBP',budget:{poster:0,study:50.09,registration:30}});
  const b=detailedBudget(plan);
  assert.deepEqual(b.lines.map(l=>l.unitCost),['50.09','30','0']);
  assert.deepEqual(b,detailedBudget(plan));
  assert.deepEqual(detailedBudget(researchPlanSchema.parse({...plan,budget:b})),b);
  assert.equal(calculateBudget(b,plan.currency).total,8009n);
  assert.deepEqual(plan.budget,{poster:0,study:50.09,registration:30});
  assert.equal(researchPlanSchema.safeParse({budget:{...b,version:3}}).success,false);
  assert.equal(detailedBudget(researchPlanSchema.parse({currency:'JPY',budget:{reading:15.50}})).lines[0].unitCost,'15.5');
});
test('unknown is never free and untrusted data remains text in spreadsheet exports',()=>{
  const line=newLine('BDT','@formula');
  const b={...emptyBudget,lines:[{...line,notes:'+2',justification:'-1',category:' =1'}]};
  assert.equal(calculateBudget(b,'BDT').incomplete,true);
  const text=budgetCsv('=IMPORTDATA("secret")',b,'BDT');
  assert.match(text,/"'=IMPORTDATA\(""secret""\)"/);
  assert.match(text,/"'@formula"/);
  assert.match(text,/"' =1"/);
  assert.match(text,/"'\+2"/);
  assert.match(text,/"'-1"/);
  assert.ok(Object.values(templates).flat().every(row=>row.length===3));
  for(const value of ['-1','0.001','1e4','NaN','Infinity','12x'])assert.equal(lineSchema.safeParse({...line,unitCost:value}).success,false);
  assert.equal(lineSchema.safeParse({...line,currency:'JPY',unitCost:'1.25'}).success,false);
  assert.equal(evidenceSchema.safeParse({...quote,url:'javascript:alert(0)'}).success,false);
});
test('only matched observations enter a supported range and median',()=>{
  const set=[quote,{...quote,id:'b',amount:'180'},{...quote,id:'c',amount:'150'}];
  assert.deepEqual(observed(set),{low:'BDT 120.00',high:'BDT 180.00',median:'BDT 150.00'});
  assert.equal(observed(set.slice(0,2))?.median,'BDT 150.00');
  for(const mismatch of [{unit:'box'},{currency:'USD' as const},{date:'2023-08-21'},{spec:'different'},{region:'Other'},{inclusions:''},{orderSize:'25'},{high:'150'}]){
    assert.equal(observed([quote,{...set[1],...mismatch}]),undefined);
  }
});
test('immutable contextual sources cannot be used as prices, including in scenario overrides',()=>{
  const line={...newLine('BDT','Printing','Communication','copy'),unitCost:'150'};
  for(const kind of ['award','unknown','budget','actual'] as const){
    const source={...quote,kind};
    assert.equal(usable(source),false);
    for(const l of [{...line,evidenceId:'a'},{...line,low:{evidenceId:'a',unitCost:'50'}}])
      assert.equal(detailedBudgetSchema.safeParse({...emptyBudget,lines:[l],evidence:[source]}).success,false);
  }
  assert.equal(usable({...quote,url:'https://gtr.ukri.org/find-research-and-innovation/project/example'}),false);
  const b={...emptyBudget,lines:[{...line,evidenceId:'a'}],evidence:[quote]};
  assert.equal(detailedBudgetSchema.parse(b).evidence[0].amount,'120');
  assert.equal(calculateBudget(b,'BDT').total,15000n);
});
test('overhead cannot be charged twice on a direct category',()=>{
  const rule={id:'a',name:'Overhead',kind:'overhead',categories:['Travel'],percent:'5',assumption:'Example only'};
  const line=newLine('BDT','Bus','Travel');
  assert.equal(detailedBudgetSchema.safeParse({...emptyBudget,lines:[line],rules:[rule,{...rule,id:'b',kind:'indirect'}]}).success,false);
  assert.equal(detailedBudgetSchema.safeParse({...emptyBudget,lines:[{...line,indirect:true}],rules:[rule]}).success,false);
});
