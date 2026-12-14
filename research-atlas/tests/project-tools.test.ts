import test from 'node:test';
import assert from 'node:assert/strict';
import { createProject } from '../src/lib/model';
import { refinement } from '../src/lib/refined-query';
import { createBackup, parseBackupFile } from '../src/lib/backup';
import { decodeWorkspace } from '../src/lib/storage';
import { manuscriptDocx } from '../src/lib/writing-docx';

test('local query filters apply alternatives, exact phrases and exclusions to metadata', () => {
  const query = refinement('mobility AND (students OR staff) AND "bus pass" NOT (survey)')!;
  assert.equal(query.seed, 'mobility');
  assert.ok(query.accepts({title:'Staff mobility',abstract:'Bus pass trial'}));
  assert.ok(!query.accepts({title:'Staff mobility survey',abstract:'Bus pass trial'}));
  assert.ok(!query.accepts({title:'Mobility',abstract:'Bus pass trial'}));
  assert.ok(!query.accepts({title:'Student mobility',abstract:'Bus route'}));
  assert.equal(refinement('ordinary keywords'), undefined);
  assert.equal(refinement('unsupported AND syntax'), undefined);
});

test('new records survive backup and do not replace existing research objectives', async () => {
  const project = createProject('Tools');
  project.objectives = 'Estimate variance';
  const date='2026-12-14';
  project.dailyObjectives = [{id:crypto.randomUUID(),text:'Compare studies',done:true,date}];
  project.contradictions = [{id:crypto.randomUUID(),sources:['a','b'],note:'Opposing results',resolved:false}];
  project.submissions = [{id:crypto.randomUUID(),venue:'Journal',date,stage:'Submitted',reference:'123'}];
  project.writingStudio = {sections:[],citations:[],evidenceLinks:[],comments:[
    {id:crypto.randomUUID(),section:'results',text:'Check uncertainty',resolved:false},
  ]};
  const loaded = decodeWorkspace({schemaVersion:8,revision:2,projects:[project]});
  const backup = await createBackup(loaded.projects);
  const restored = await parseBackupFile(JSON.stringify(backup));
  assert.deepEqual(restored.projects, [project]);
});

test('nested headings keep distinct Word styles', () => {
  const bytes = manuscriptDocx('Study', '### Parent\n#### Child');
  const xml = new TextDecoder().decode(bytes);
  assert.match(xml, /w:pStyle w:val="Heading2"/);
  assert.match(xml, /w:pStyle w:val="Heading3"/);
  assert.match(xml, /w:outlineLvl w:val="2"/);
});
