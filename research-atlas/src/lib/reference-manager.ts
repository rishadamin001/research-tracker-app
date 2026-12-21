import {z} from 'zod';
import {bibliographyName} from './bibliography-metadata';

export const referenceTypes = ['article-journal','book','chapter','paper-conference','thesis','report','webpage','dataset','article'] as const;
const text=z.string().trim().max(500);
const date=z.string().regex(/^\d{4}(?:-(?:0[1-9]|1[0-2])(?:-\d{2})?)?$/).refine(d=>!d.startsWith('0000')&&(d.length!==10||z.iso.date().safeParse(d).success));
const safeLink=z.string().trim().max(2048).refine(value=>{
  try {const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password}
  catch{return false}
},'Use an http or https link without credentials.');
const key=z.string().min(1).max(1100);
const plainId=z.string().trim().min(1).max(512).refine(s=>!['__proto__','constructor','prototype'].includes(s));
const fields=z.object({
  type:z.enum(referenceTypes),title:z.string().trim().min(1).max(20000),
  authors:z.array(bibliographyName).max(500),editors:z.array(bibliographyName).max(500).optional(),
  date:date.optional(),journal:text.optional(),volume:text.optional(),issue:text.optional(),pages:text.optional(),
  edition:text.optional(),publisher:text.optional(),
  doi:z.string().trim().max(300).regex(/^10\.\d{4,9}\/\S+$/i).optional(),
  pmid:z.string().regex(/^[1-9]\d{0,11}$/).optional(),isbn:text.optional(),
  url:safeLink.optional(),accessed:date.optional(),source:text.min(1),retrieved:z.iso.datetime().optional(),
});
export const referenceSchema=fields.extend({id:plainId});
export type Reference=z.infer<typeof referenceSchema>;
const unique=(list:string[])=>new Set(list).size===list.length;
export const referenceManagerSchema=z.object({
  version:z.literal(1),
  standalone:z.array(referenceSchema).max(5000).refine(s=>unique(s.map(i=>i.id))),
  corrections:z.array(z.object({key,patch:fields.partial(),clear:z.array(fields.keyof()).max(20).optional()})).max(5000).refine(s=>unique(s.map(i=>i.key))),
  collections:z.array(z.object({id:plainId,name:text.min(1).max(120),keys:z.array(key).max(5000).refine(unique)})).max(200).refine(s=>unique(s.map(i=>i.id))),
});
export type ReferenceManager=z.infer<typeof referenceManagerSchema>;
export const emptyManager:ReferenceManager={version:1,standalone:[],corrections:[],collections:[]};

// Imports preserve current corrections and collection order. Reimport never duplicates a stable ID.
export function mergeReferenceManagers(existing?:ReferenceManager,incoming?:ReferenceManager) {
  if(!incoming)return existing;
  const base=existing??emptyManager;
  const merge=<T,>(old:T[],added:T[],id:(item:T)=>string)=>{
    const seen=new Set(old.map(id));
    return [...old,...added.filter(i=>!seen.has(id(i)))];
  };
  return referenceManagerSchema.parse({version:1,
    standalone:merge(base.standalone,incoming.standalone,r=>r.id),
    corrections:merge(base.corrections,incoming.corrections,c=>c.key),
    collections:merge(base.collections,incoming.collections,c=>c.id),
  });
}
