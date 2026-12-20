import type { Project } from '@/lib/model';

type Subject = Pick<Project,'topic'|'question'|'setting'>;
type Phrase = { text:string; hint?:string };

// These are local editing options. Never send a project question or setting on mount.
const fillers = new Set('a an the do did are does and for how why of to is what with in can from at on by that they their as about this which who among কি কী কেন করে কীভাবে কোন'.split(' '));
export function searchTerms(subject:string){
  const words = subject.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}+-]*/gu) ?? [];
  return [...new Set(words.filter(word=>!fillers.has(word.toLowerCase())))].slice(0,7);
}
export function projectPhrases({topic,question,setting}:Subject):Phrase[]{
  const ideas:Phrase[]=[];
  function add(value:string,hint?:string){
    const text=value.trim().slice(0,150);
    if(text.length>=3 && !ideas.some(item=>item.text.toLowerCase()===text.toLowerCase()))ideas.push({text,hint});
  }
  const subject = topic.trim() || searchTerms(question).join(' ');
  add(subject);
  add(searchTerms(question).join(' '));
  if(!subject)return ideas;
  if(setting.trim())add(subject+' '+setting.trim());
  if(/\b(?:ai|artificial intelligence|chatgpt)\b|এআই|কৃত্রিম বুদ্ধিমত্তা/i.test(subject+' '+question)
    && /learn|education|student|course|বিশ্ববিদ্যাল|শিক্ষ|পড়াশোনা/i.test(subject+' '+question)){
    add('AI use in universities','বিশ্ববিদ্যালয়ে এআই ব্যবহার');
    add('Student experiences with AI tools','এআই ব্যবহারে শিক্ষার্থীদের অভিজ্ঞতা');
    add('AI-assisted coursework','পড়াশোনায় এআইয়ের সহায়তা');
    add('Student acceptance of generative AI','শিক্ষার্থীরা জেনারেটিভ এআই কীভাবে গ্রহণ করেন');
  }
  const terms = searchTerms(subject).join(' ');
  if(terms){
    add(terms+' literature review','আগের গবেষণার পর্যালোচনা');
    add(terms+' research methods','গবেষণার পদ্ধতি');
  }
  return ideas.slice(0,5);
}
