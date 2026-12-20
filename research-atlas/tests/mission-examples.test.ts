import assert from 'node:assert/strict';
import {test} from 'node:test';
import {exampleFor,examples,lenses,suggestedQuestion,workedExample} from '../src/components/guided/MissionExamples';
import {lessons} from '../src/components/guided/MissionContent';
import type {Stage} from '../src/lib/model';

test('The example catalogue pairs English and Bangla for each stage and includes non-survey approaches',()=>{
  assert.equal(new Set(examples.map(item=>item.id)).size,examples.length);
  assert.equal(new Set(examples.flatMap(item=>item.applicableResearchTypes)).size,8);
  for(const item of examples){
    for(const pair of [item.practiceLabel,item.discipline,item.topic,item.focus,item.question,item.method,
      ...Object.keys(lessons).map(stage=>workedExample(item,stage as Stage))]){
      assert.match(pair[0],/[a-z]/i);
      assert.match(pair[1],/\p{Script=Bengali}/u);
      assert.doesNotMatch(pair.join(' '),/undefined|\ufffd/);
    }
    assert.equal(exampleFor({discipline:item.discipline[0],topic:'',domain:''})?.id,item.id);
  }
});

test('Project topics take priority over broad Journey areas and optional profile fields',()=>{
  const sample={topic:'Information systems',domain:'',discipline:'Business & management'};
  const item=exampleFor(sample,'Computer science','computing');
  assert.equal(item?.id,'information-systems');
  assert.match(workedExample(item,'topic')[0],/registration/);
  assert.equal(exampleFor({...sample,topic:'তথ্যব্যবস্থা'})?.id,'information-systems');
  assert.equal(exampleFor({...sample,topic:'',domain:'Machine learning'})?.id,'computer-science');
  assert.equal(exampleFor({...sample,topic:'Software engineering'})?.id,'computer-science');
  assert.equal(exampleFor({...sample,topic:'',discipline:''}),undefined);
});

test('Question suggestions use the chosen aim and preserve mixed-script input',()=>{
  assert.equal(suggestedQuestion('AI tools','university students','Use in coursework',false),'How do university students use AI tools for coursework?');
  assert.equal(suggestedQuestion('AI tools','','Use in coursework',false),'');
  assert.equal(suggestedQuestion('AI tools','students','',false),'');
  for(const lens of lenses){
    const bn=suggestedQuestion('বাংলা search','Tool B',lens[0],true);
    assert.ok(bn.includes('বাংলা search')&&bn.includes('Tool B')&&bn.endsWith('?'));
  }
});
