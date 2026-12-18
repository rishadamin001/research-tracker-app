import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createProject,paperSchema} from '../src/lib/model';
import {decodeWorkspace} from '../src/lib/storage';
import {taskStatus,updateProject} from '../src/lib/workflow';
import {recordMission,score} from '../src/lib/quest';

test('milestones depend on saved work and remain unique after restore and revision',()=>{
  const p=createProject('Pilot');
  assert.equal(recordMission(p,'question',true),undefined);
  Object.assign(p,{experience:'Beginner',goal:'Explore',topic:'Space',topicRationale:'Available',question:'Which spaces?',objectives:'Identify sites'});
  assert.equal(recordMission(p,'question',false),undefined);
  for(const stage of ['topic','profile','question','question'] as const)p.quest=recordMission(p,stage,true);
  assert.equal(score(p.quest,['research','research']).xp,95);
  p.papers=[paperSchema.parse({id:'p',title:'One',authors:'A',year:2024,doi:null,journal:'Example',url:'https://example.org',oa:null,source:'Import'})];
  p.quest=recordMission(p,'discover',true);
  const restored=decodeWorkspace({schemaVersion:3,projects:[p]}).projects[0];
  const changed=updateProject(restored,{question:'Which campus spaces?'});
  assert.equal(taskStatus(changed,'discover'),'Needs review');
  assert.equal(score(changed.quest,[]).xp,105);
  assert.deepEqual(recordMission(changed,'discover',true),p.quest);
  assert.equal(changed.papers.length,1);
});
