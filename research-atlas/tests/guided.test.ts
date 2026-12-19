import test from 'node:test';
import assert from 'node:assert/strict';
import {guidedSchema,defaultGuided,guidedMessages,navCopy,papersLabel,message,dateLabel} from '../src/lib/guided';
test('Guided messages share named fields and localized number and date presentation',()=>{
  const tokens=(value:string)=>value.match(/\{\w+\}/g)?.sort()??[];
  for (const [en,bn] of Object.values(guidedMessages)){
    assert.ok(en.trim());assert.match(bn,/\p{Script=Bengali}/u);assert.deepEqual(tokens(bn),tokens(en));
  }
  for(const name of Object.values(navCopy)) assert.match(name,/\p{Script=Bengali}/u);
  assert.equal(papersLabel(1,false),'1 paper in your plan');
  assert.match(papersLabel(3,true),/৩/);
  assert.match(message('mission',true,{step:2,total:5}),/৫.*২/);
  assert.match(dateLabel(new Date('2026-10-10'),true),/২০২৬/);
});
test('Invalid Guided choices cannot introduce arbitrary languages, colors, or fields',()=>{
  assert.deepEqual(guidedSchema.parse({language:'invalid',appearance:'blue',step:200,palette:'url(x)',manuscript:'text'}),defaultGuided);
});