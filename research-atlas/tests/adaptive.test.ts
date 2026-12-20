import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createProject,paperSchema} from '../src/lib/model';
import {keepMissionAfterRename,guidedAction,loadMission,saveMission,startMission} from '../src/lib/mission';
import {projectPhrases} from '../src/components/discovery/guided-phrases';
import {publishToolFromHash} from '../src/components/publishing/publish-tools';

test('the same recommendation respects unfinished work, review, confirmations and external tool saves',()=>{
  const storage=new Map<string,string>();
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    setItem:(k:string,v:string)=>storage.set(k,v),getItem:(k:string)=>storage.get(k)??null,
  }});
  try{
    const p=createProject();
    const fields={discipline:'Information Systems',goal:'Compare',experience:'Beginner',topic:'Course registration',topicRationale:'Available records',question:'How?',objectives:'Compare'};
    Object.assign(p,fields);
    assert.equal(guidedAction(undefined,{journey:true}).destination,'primer');
    assert.equal(guidedAction(undefined,{idea:true}).destination,'idea');
    assert.equal(guidedAction(p).optionalMissionId,'discover');
    const draft={...startMission(p,'question'),step:'question' as const,data:{question:'How do students enroll?'}};
    assert.ok(saveMission(p.id,draft));
    const renamed={...p,title:'Student registration', updatedAt:'2026-12-18T04:00:00.000Z'};
    keepMissionAfterRename(p,renamed);
    assert.equal(loadMission(renamed).step,'question');
    assert.equal(loadMission(renamed).data.question,'How do students enroll?');
    keepMissionAfterRename(p,{...renamed,updatedAt:'2026-12-18T05:00:00.000Z'});
    assert.equal(loadMission(renamed).base,renamed.updatedAt);
    const m=startMission(p,'discover');
    assert.ok(saveMission(p.id,{...m,step:'tool'}));
    p.papers.push(paperSchema.parse({id:'1',title:'One',authors:'A',year:2025,doi:null,journal:'J',url:'',oa:null,source:'Import'}));
    p.updatedAt='2026-12-19T04:00:00.000Z';
    assert.equal(guidedAction(p).optionalMissionId,'screen');
    assert.equal(loadMission(p).paper,0);
    p.needsReview=['methods'];
    assert.equal(guidedAction(p).explanationKey,'review');
    const question=startMission(p,'question');
    assert.ok(saveMission(p.id,{...question,step:'question',data:{question:'My draft'}}));
    assert.equal(guidedAction(p).optionalMissionId,'question');
    p.updatedAt='2026-12-19T04:03:00.000Z';
    assert.equal(guidedAction(p).explanationKey,'recover');
    assert.equal(loadMission(p).data.question,'My draft');
    assert.equal(p.question,fields.question);
    assert.equal(guidedAction(createProject()).optionalMissionId,'profile');
  }finally{
    if(descriptor)Object.defineProperty(globalThis,'localStorage',descriptor);
    else Reflect.deleteProperty(globalThis,'localStorage');
  }
});

test('search suggestions are short, optional, unique and preserve the original project',()=>{
  const source=Object.freeze({topic:'AI-assisted learning',question:'How do students use AI tools?',setting:'Dhaka'});
  const options=projectPhrases(source);
  assert.ok(options.some(o=>o.text==='AI use in universities' && o.hint?.includes('এআই')));
  assert.equal(options.length,new Set(options.map(o=>o.text.toLowerCase())).size);
  assert.ok(options.every(o=>o.text.length<=150));
  assert.equal(source.question,'How do students use AI tools?');
});

test('deep links can open a publishing task directly and unknown choices return to the guide',()=>{
  for(const name of ['match','catalogue','venues','basics','conferences','submission']){
    assert.equal(publishToolFromHash('#publish-hub?tool='+name),name);
  }
  assert.equal(publishToolFromHash('#publish-hub?tool=unknown'),'guide');
});
