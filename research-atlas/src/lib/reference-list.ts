import {collectLibrary, type RetainedReference} from './atlas-library';
import {normalizeDoi, type Project, type Paper} from './model';
import {referenceSchema, type Reference, type ReferenceManager} from './reference-manager';

export const referenceLabels:Record<Reference['type'],string>={
  'article-journal':'Journal article', book:'Book', chapter:'Book chapter', 'paper-conference':'Conference paper',
  thesis:'Thesis', report:'Report', webpage:'Website', dataset:'Dataset', article:'Other article',
};
export const fieldLabels={
  date:'Publication date',journal:'Journal or publication title',volume:'Volume',issue:'Issue',pages:'Pages',
  edition:'Edition',publisher:'Publisher',doi:'DOI',pmid:'PMID',isbn:'ISBN',url:'URL',accessed:'Accessed date',
};
export const detailFields=Object.keys(fieldLabels) as (keyof typeof fieldLabels)[];
export function nameText(person:Reference['authors'][number]){
  return 'literal' in person ? person.literal : [person.given,person.family].filter(Boolean).join(' ');
}
const clean=(s?:string)=>s && !/^(?:unknown(?: authors?)?|source not supplied|untitled work|authors? not (?:supplied|available))$/i.test(s.trim())?s.trim():undefined;

function resourceType(paper:Paper):Reference['type']{
  const type=paper.workType || paper.venueType || '';
  if(/chapter|book-section/i.test(type))return 'chapter';
  if(/book|monograph/i.test(type))return 'book';
  if(/dataset/i.test(type))return 'dataset';
  if(/thesis|dissertation/i.test(type))return 'thesis';
  if(/proceedings|conference/i.test(type))return 'paper-conference';
  if(/report/i.test(type))return 'report';
  if(/webpage|website/i.test(type))return 'webpage';
  return /journal/i.test(type) || clean(paper.journal)?'article-journal':'article';
}
export function pmidFrom(...values:(string|undefined)[]){
  return values.map(s=>s?.match(/^(?:https?:\/\/(?:europepmc\.org\/article\/MED\/|pubmed\.ncbi\.nlm\.nih\.gov\/)|pmid:)([1-9]\d{0,11})\/?$/i)?.[1]).find(Boolean);
}
export function paperReference(paper:Paper,id:string):Reference {
  const m=paper.bibliographyMetadata;
  const names=paper.referenceAuthors?.length?paper.referenceAuthors:[paper.authors];
  const authors=m?.authors??names.flatMap(s=>{const literal=clean(s);return literal&&literal.length<=500?[{literal}]:[]});
  const date=paper.publicationDate || (paper.year?String(paper.year)+(m?.publicationMonth?'-'+String(m.publicationMonth).padStart(2,'0'):''):undefined);
  let doi;
  try{if(paper.doi)doi=normalizeDoi(paper.doi)}catch{ /* Unverified Library identifiers remain on the original paper. */ }
  const pmid=pmidFrom(paper.id,paper.url);
  return {id,type:resourceType(paper),title:clean(paper.title)??'',authors,doi,pmid,
    url:referenceSchema.shape.url.safeParse(paper.url).data, date:referenceSchema.shape.date.safeParse(date).data,
    isbn:paper.isbn, source:clean(paper.source)?.slice(0,500)||'Atlas Library',
    journal:referenceSchema.shape.journal.safeParse(clean(paper.journal)).data,
    volume:m?.volume,issue:m?.issue,pages:m?.pages,publisher:referenceSchema.shape.publisher.safeParse(clean(paper.publisher)).data};
}

export function needsReview(item:Reference){
  const missing:string[]=[];
  if(!item.title)missing.push('title');
  if(!item.authors.length && !item.editors?.length)missing.push('author or editor');
  if(!item.date)missing.push('publication date');
  if(['article-journal','chapter','paper-conference'].includes(item.type)&&!item.journal)missing.push('publication title');
  if(['book','report','thesis'].includes(item.type)&&!item.publisher)missing.push('publisher or institution');
  if(item.type==='webpage'&&!item.url)missing.push('URL');
  if(item.type==='webpage'&&!item.accessed)missing.push('accessed date');
  return missing;
}

// The Library key is stable across metadata overrides. No project text or evidence is copied.
export function referenceList(projects:Project[],retained:RetainedReference[],manager:ReferenceManager){
  const overrides=new Map(manager.corrections.map(c=>[c.key,c]));
  const linked=collectLibrary(projects,retained).map(({paper,key,links})=>{
    const original=paperReference(paper,key);
    const correction=overrides.get(key);
    const item={...original,...correction?.patch};
    for(const field of correction?.clear??[]) if(detailFields.some(k=>k===field)||field==='editors') Reflect.deleteProperty(item,field);
    return {item,original,projects:links.map(link=>link.projectId)};
  });
  return [...manager.standalone.map(item=>({item:{...item,id:'standalone:'+item.id},original:undefined,projects:[] as string[]})),...linked];
}
export type ReferenceRow=ReturnType<typeof referenceList>[number];
export function correct(manager:ReferenceManager,row:ReferenceRow,item:Reference):ReferenceManager{
  if(!row.original)return {...manager,standalone:manager.standalone.map(old=>'standalone:'+old.id===row.item.id?{...item,id:old.id}:old)};
  const fields=['type','title','authors','editors',...detailFields] as const;
  const changed=fields.filter(k=>JSON.stringify(item[k])!==JSON.stringify(row.original?.[k]));
  const patch=Object.fromEntries(changed.filter(k=>item[k]!==undefined).map(k=>[k,item[k]]));
  const clear=changed.filter(k=>item[k]===undefined);
  const corrections=manager.corrections.filter(c=>c.key!==row.item.id);
  if(changed.length)corrections.push({key:row.item.id,patch,clear});
  return {...manager,corrections};
}

const normalized=(s:string)=>s.normalize('NFC').toLowerCase().replace(/[\s\p{P}]+/gu,'');
export function duplicateIndex(items:Reference[]){
  const known=new Map<string,string>();
  function check(item:Reference,add=false){
    const author=item.authors[0]??item.editors?.[0];
    const isbn=item.isbn?.replace(/[^0-9X]/gi,'').toUpperCase();
    const keys=[
      item.doi&&'DOI:'+item.doi.toLowerCase(), item.pmid&&'PMID:'+item.pmid,
      isbn&&item.type==='book'&&'ISBN:'+isbn,
      author&&item.date&&item.title&&'Title:'+normalized(item.title)+'|'+normalized('literal' in author?author.literal:author.family)+'|'+item.date.slice(0,4),
    ].filter((k):k is string=>!!k);
    const match=keys.find(k=>known.has(k)&&known.get(k)!==item.id);
    if(add)for(const key of keys)if(!known.has(key))known.set(key,item.id);
    return match?.startsWith('DOI:')?'Same DOI':match?.startsWith('PMID:')?'Same PMID':match?'Possible duplicate — review.':'';
  }
  items.forEach(i=>check(i,true));
  return check;
}
