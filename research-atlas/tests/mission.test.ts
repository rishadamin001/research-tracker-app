import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createProject,paperSchema} from '../src/lib/model';
import {roadmap,taskStatus,updateProject} from '../src/lib/workflow';
import {applyMission,missionSteps,startMission} from '../src/lib/mission';
import {lessons} from '../src/components/guided/MissionContent';

test('every mission teaches in both languages and starts without committing any data',()=>{
  const p=createProject(),before=structuredClone(p);
  for(const {id} of roadmap) {
    const m=startMission(p,id);
    assert.equal(missionSteps(p,m)[0],'learn');
    for(const [en,bn] of Object.values(lessons[id])){
      assert.match(en,/[a-z]/);assert.match(bn,/\p{Script=Bengali}/u);
    }
  }
  assert.deepEqual(p,before);
});

test('mission changes reject stale work and preserve actual screening events and revisions',()=>{
  const p=createProject();
  p.papers=[paperSchema.parse({id:'1',title:'One',authors:'A',year:2025,doi:null,journal:'J',url:'',oa:null,source:'Import'})];
  p.question='Where?';
  const draft=startMission(p,'screen');
  draft.data={decision:'include',reason:'Within scope'};
  const screened=updateProject(p,applyMission(p,draft)!,'2026-10-01T00:00:00.000Z');
  assert.equal(taskStatus(screened,'screen'),'Complete');
  assert.equal(applyMission(screened,draft),undefined);
  const change=startMission(screened,'question');
  change.data={question:'Where on campus?',objectives:'Compare locations'};
  const revised=updateProject(screened,applyMission(screened,change)!);
  assert.equal(taskStatus(revised,'screen'),'Needs review');
  assert.equal(revised.papers[0].screeningEvents?.[0].reason,'Within scope');
  assert.ok(revised.questionVersions?.length);
  const data=startMission(p,'data');
  data.data={dataPlan:'Store coded files offline'};
  assert.equal(taskStatus(updateProject(p,applyMission(p,data)!),'data'),'In progress');
});
