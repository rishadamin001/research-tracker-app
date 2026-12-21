import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createProject,paperSchema} from '../src/lib/model';
import {emptyManager,type Reference,referenceManagerSchema} from '../src/lib/reference-manager';
import {duplicateIndex,referenceList,correct} from '../src/lib/reference-list';

test('canonical papers retain author structure, corrections and the original record',()=>{
  const project=createProject('Working draft');
  const paper=paperSchema.parse({id:'https://europepmc.org/article/MED/31452104',title:'Library title',authors:'Team',year:2021,
    journal:'Original',doi:'https://doi.org/10.1234/EXAMPLE',source:'Europe PMC',url:'',oa:null,notes:'Unrelated',
    bibliographyMetadata:{authors:[{literal:'Team'}],publicationMonth:2}});
  project.papers.push(paper);
  const rows=referenceList([project,{...project,id:'second'}],[],emptyManager);
  assert.equal(rows.length,1);
  const {item}=rows[0];
  assert.equal(item.pmid,'31452104');
  assert.equal(item.date,'2021-02');
  assert.equal(item.id,'doi:10.1234/example');
  const saved=referenceManagerSchema.parse(correct(emptyManager,rows[0],{...item,journal:undefined,title:'New title'}));
  assert.deepEqual(saved.corrections,[{key:item.id,patch:{title:'New title'},clear:['journal']}]);
  const retained=referenceList([],[{key:item.id,paper}],saved)[0];
  assert.equal(retained.item.title,'New title');
  assert.equal(retained.item.journal,undefined);
  assert.equal(paper.title,'Library title');
  assert.equal(paper.notes,'Unrelated');
});
test('possible duplicates need review and chapter ISBN alone does not identify a source',()=>{
  const ref:Reference={id:'one',type:'chapter',title:'One',authors:[{literal:'Team'}],date:'2025',isbn:'1234567890',source:'Manual',doi:'10.1234/abc',pmid:'123'};
  const check=duplicateIndex([ref]);
  const next={...ref,id:'two',doi:undefined,pmid:undefined};
  assert.equal(check({...next,doi:'10.1234/ABC'}),'Same DOI');
  assert.equal(check({...next,pmid:'123'}),'Same PMID');
  assert.equal(check(next),'Possible duplicate — review.');
  assert.equal(check({...next,title:'Another'}),'');
  assert.equal(check(ref),'');
});
