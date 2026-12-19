import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {practiceLessons} from '../src/lib/practice-lessons';
import {banglaLesson} from '../src/components/guided/AcademyBn';
import {studyCopy} from '../src/components/guided/studyCopy';
import {navCopy, guidedMessages} from '../src/lib/guided';
import {chapterNames, titles, states} from '../src/components/guided/QuestBn';
import {fieldLabels, practices, reviewBn, lessons} from '../src/components/guided/MissionContent';
import {tourCopy} from '../src/components/guided/TourBn';
import {disciplines} from '../src/lib/conferences';
import {submissionLabels} from '../src/lib/conference-filters';
import {projectTabs} from '../src/lib/workspace-navigation';
import {dmpFields} from '../src/lib/study-planning';
import {roadmap} from '../src/lib/workflow';

function bangla(text:string){
  assert.match(text,/\p{Script=Bengali}/u);
  assert.doesNotMatch(text,/\ufffd|\{\{|undefined|^guided\./);
}
test('Guided navigation, status and help catalogues have usable labels',()=>{
  for(const key of ['Home','My Research','Discover','Library','Learn','Publish','My projects','Preferences','Privacy & data','New project','Save and exit','Close','Search','Local storage unavailable'] as const){
    assert.ok(Object.hasOwn(navCopy,key),key);
    bangla(navCopy[key]);
  }
  bangla(guidedMessages.storage[1]);
  for(const {id} of roadmap){
    bangla(titles[id]);
    for(const text of reviewBn[id])bangla(text);
    for(const pair of Object.values(lessons[id]))bangla(pair[1]);
  }
  for(const value of [...chapterNames,...Object.values(states)])bangla(value);
  for(const [en,bn] of Object.values(fieldLabels)){
    assert.ok(en.trim());bangla(bn);
  }
  for(const activity of Object.values(practices)){
    for(const [en,bn] of [activity.prompt,activity.feedback,...activity.choices]){
      assert.ok(en.trim());bangla(bn);
    }
  }
  for(const file of ['tourSteps.ts','SectionWalkthrough.tsx']){
    const code=readFileSync('src/components/onboarding/'+file,'utf8');
    const targets=[...code.matchAll(/\{ target: '([^']+)', title:/g)].map(m=>m[1]);
    assert.ok(targets.length>0);
    for(const target of targets.filter(t=>!t.startsWith('writing-'))){
      const localized=tourCopy(target);
      assert.ok(localized,target);
      bangla(localized[0]);bangla(localized[1]);
    }
  }
});

test('Every Academy activity retains IDs, answer positions, exercise type and navigation in Bangla',()=>{
  for(const lesson of practiceLessons){
    const original=structuredClone(lesson);
    const bn=banglaLesson(lesson);
    assert.equal(bn.id,lesson.id);
    assert.equal(bn.application.target,lesson.application.target);
    assert.equal(bn.correct,lesson.correct);
    assert.deepEqual(bn.multiple?.correct,lesson.multiple?.correct);
    assert.equal(bn.options.length,lesson.options.length);
    for(const value of [bn.title,bn.takeaway,bn.question,bn.reflection,bn.application.label,bn.application.task,bn.application.check])bangla(value);
    for(const option of bn.options){bangla(option.answer);bangla(option.feedback);}
    for(const example of bn.examples){bangla(example.scenario);bangla(example.reasoning);}
    assert.deepEqual(lesson,original);
  }
});

test('Study labels contain plain Bangla text and never shadow the shared navigation dictionary',()=>{
  for(const [key,label] of Object.entries(studyCopy)){
    assert.match(key,/[A-Za-z]/);
    assert.equal(Object.hasOwn(navCopy,key),false,key);
    bangla(label);
    assert.doesNotMatch(label,/^\S+\.\S+$|[{}]/);
  }
});

test('Guided project tools and conference filters have authored translations for their display labels',()=>{
  const copy:Record<string,string>={...navCopy,...studyCopy};
  for(const key of [
    ...projectTabs.map(([,title])=>title),
    ...roadmap.flatMap(step=>[step.group,step.title,step.detail]),
    ...dmpFields.flatMap(([,label,hint])=>[label,hint]),
    ...disciplines,...Object.values(submissionLabels),
    'Choose a workspace','Project workspace','Active research project','Add to calendar',
    'Reference exchange','Export notebook','Question planning steps','Next step','Previous step',
  ]){
    assert.ok(Object.hasOwn(copy,key),key);
    bangla(copy[key]);
  }
});
