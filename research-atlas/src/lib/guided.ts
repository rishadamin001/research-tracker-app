import {z} from 'zod';

export const guidedKey = 'atlas-guided-v1';
const label=z.string().max(220).catch('');
export const guidedSchema=z.object({
  language:z.enum(['easy-en','en-with-bn-help','bn']).catch('easy-en'),
  appearance:z.enum(['light','dark','system']).catch('light'),
  palette:z.enum(['teal','blue','forest','purple']).catch('teal'),
  university:label, institutionId:label, department:label,
  area:z.enum(['','business','computing','engineering','science','health','social','humanities','law','environment','other']).catch(''),
  experience:z.enum(['','first','class','research']).catch(''),
  tools:z.boolean().catch(false), goal:label, step:z.number().int().min(0).max(7).catch(0),
  status:z.enum(['new','paused','done','skipped']).catch('new'),
});
export type GuidedPrefs=z.infer<typeof guidedSchema>;
export const defaultGuided=guidedSchema.parse({});
export function readGuided(scope:string,theme:GuidedPrefs['appearance']) {
  try {
    const raw=localStorage.getItem(guidedKey+':'+scope);
    if(raw)return guidedSchema.parse(JSON.parse(raw));
  } catch { /* An invalid preference never blocks project recovery. */ }
  return {...defaultGuided,appearance:theme};
}

export const navCopy={
  'Home':'শুরু','Atlas Journey':'অ্যাটলাস যাত্রা','My Research':'আমার গবেষণা','Discover':'খুঁজুন','Library':'লাইব্রেরি',
  'Learn':'শিখুন','Publish':'প্রকাশনা','My projects':'আমার প্রকল্প','Preferences':'পছন্দ','Privacy & data':'গোপনীয়তা ও তথ্য',
  'New project':'নতুন প্রকল্প','Support':'সহায়তা','Terms':'শর্তাবলি','New':'নতুন','More':'আরও',
  'Save and exit':'সংরক্ষণ করে বের হন','Search':'খুঁজুন','Scholars':'গবেষক','Search history':'আগের অনুসন্ধান',
  'Explore connections':'সম্পর্ক দেখুন','Explore disciplines':'বিষয় দেখুন',
  'Research notebook':'গবেষণার খাতা','Start a project':'প্রকল্প শুরু করুন','Close':'বন্ধ করুন',
  'Guide me from the beginning':'শুরু থেকে দেখান','I already have a topic':'আমার বিষয় ঠিক করা আছে',
  'Start from research papers':'গবেষণাপত্র দিয়ে শুরু করি','Set up manually':'নিজে তথ্য লিখব',
  'Resume your Atlas Journey':'যেখানে থেমেছিলেন সেখান থেকে শুরু করুন','Choose a subject and explore ideas':'বিষয় বেছে ধারণা খুঁজুন',
  'Shape it into a question in Idea Lab':'আইডিয়া ল্যাবে প্রশ্ন বানান','Use saved papers or find your first source':'সংরক্ষিত গবেষণাপত্র নিন বা নতুন উৎস খুঁজুন',
  'Enter the project details yourself':'প্রকল্পের তথ্য লিখুন','Guided Explorer':'ধাপে ধাপে শিখুন',
} as const;
export const localeFor=(bn:boolean)=>bn?'bn-BD':'en';
export const quantity=(n:number,bn:boolean)=>new Intl.NumberFormat(localeFor(bn)).format(n);
export const dateLabel=(date:Date,bn:boolean)=>new Intl.DateTimeFormat(localeFor(bn),{dateStyle:'medium'}).format(date);
export type Pair=readonly [string,string];
export const guidedMessages={
  papers:['{count} papers in your plan','আপনার পরিকল্পনায় {count}টি গবেষণাপত্র'],
  paper:['{count} paper in your plan','আপনার পরিকল্পনায় {count}টি গবেষণাপত্র'],
  mission:['Step {step} of {total}','{total}টি ধাপের মধ্যে {step} নম্বর ধাপ'],
  storage:['Your choices will only last in this tab. Allow browser storage to keep them.','পছন্দগুলো শুধু এই ট্যাবেই থাকবে। পরে পেতে ব্রাউজারে তথ্য রাখার অনুমতি দিন।']
} as const satisfies Record<string,Pair>;
type Fields<S extends string>=S extends `${string}{${infer K}}${infer R}`?K|Fields<R>:never;
export function message<K extends keyof typeof guidedMessages>(key:K,bn:boolean,values:Record<Fields<typeof guidedMessages[K][0]>,number>){
  return guidedMessages[key][bn?1:0].replace(/\{(\w+)\}/g,(_,name:Fields<typeof guidedMessages[K][0]>)=>quantity(values[name],bn));
}
export function papersLabel(n:number,bn:boolean){return message(new Intl.PluralRules(localeFor(bn)).select(n)==='one'?'paper':'papers',bn,{count:n});}
