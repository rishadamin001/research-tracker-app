import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, Bookmark, BriefcaseBusiness, Building2, CalendarDays,
  Check, ChevronRight, Code2, Compass, Download, HeartPulse, LibraryBig, Minus, Plus,
  Quote, Search, ShieldCheck, Sparkles, Wallet
} from 'lucide-react';
import { useGuided } from '../guided/context';
import { ScholarPortrait } from '../discovery/ScholarPortrait';
import { AtlasDialog } from '../shared/AtlasDialog';
import { features } from '../workspace/features';
import './FeatureTour.css';

type ExampleProps = { bn:boolean };
const topics = [
  [BriefcaseBusiness,'Business','ব্যবসা',['Mobile banking in rural areas','Trust in online shops'],['গ্রামে মোবাইল ব্যাংকিং','অনলাইন দোকানে আস্থা']],
  [Code2,'Technology','প্রযুক্তি',['Study apps and attention','Campus internet access'],['পড়ার অ্যাপ ও মনোযোগ','ক্যাম্পাসে ইন্টারনেট সুবিধা']],
  [HeartPulse,'Health','স্বাস্থ্য',['Sleep and memory','Access to clean water'],['ঘুম ও স্মৃতিশক্তি','বিশুদ্ধ পানির সুবিধা']],
  [Sparkles,'Something else','অন্য কিছু',['Urban shade trees','Language in local news'],['শহরের ছায়াদানকারী গাছ','স্থানীয় খবরের ভাষা']],
] as const;

function TopicExample({bn}:ExampleProps) {
  const [index,choose]=useState(0);
  return <>
    <div className="ft-categories">{topics.map(([Icon,en,bangla],i)=>
      <button key={en} type="button" aria-pressed={index===i} onClick={()=>choose(i)}><Icon size={26}/>{bn?bangla:en}</button>)}</div>
    <div className="ft-paper ft-ideas" aria-live="polite">
      <Compass key={index} size={54} strokeWidth={1.4}/>
      <div>{topics[index][bn?4:3].map(label=><strong key={label}>{label}</strong>)}</div>
    </div>
  </>;
}

function DemoBookmark({bn,name}:{bn:boolean;name:string}) {
  const [saved,set]=useState(false);
  return <button type="button" className="ft-save" aria-pressed={saved}
    aria-label={(saved ? (bn?'লাইব্রেরি থেকে সরান':'Remove from Library') : (bn?'লাইব্রেরিতে রাখুন':'Save to Library'))+' · '+name}
    onClick={()=>set(!saved)}><Bookmark size={18} fill={saved?'currentColor':'none'}/>
    {saved?(bn?'লাইব্রেরিতে আছে':'In Library'):(bn?'রাখুন':'Save')}</button>;
}

const papers=[
  ['A campus sleep diary','How do bedtimes change during exams?'],
  ['Sleep and memory in students','A review of sleep and recall after studying.'],
] as const;
function PapersExample({bn}:ExampleProps) {
  const [open,set]=useState<number>();
  return <>
    <div className="ft-query"><Search size={20}/>{bn?'ঘুম ও শিক্ষার্থী':'Sleep and students'}<span>{bn?'২টি ফল':'2 results'}</span></div>
    {papers.map(([paper,note],i)=><div className="ft-paper" key={paper}>
      <button type="button" className="ft-link" aria-expanded={open===i} onClick={()=>set(open===i?undefined:i)}>{paper}<ChevronRight size={18}/></button>
      <DemoBookmark bn={bn} name={paper}/>
      {open===i&&<p className="ft-full">{note}</p>}
    </div>)}
  </>;
}

function ScholarsExample({bn}:ExampleProps) {
  return <>
    <div className="ft-paper">
      <ScholarPortrait scholar={{id:'A5086198262',orcid:'https://orcid.org/0000-0002-9322-3515'}}/>
      <div><strong>Yoshua Bengio</strong><small>{bn?'গভীর শিখন · কৃত্রিম বুদ্ধিমত্তা':'Deep learning · AI'}</small></div>
      <DemoBookmark bn={bn} name="Yoshua Bengio"/>
    </div>
    <div className="ft-paper ft-connected">
      <Building2 size={32}/><div><strong>Université de Montréal</strong><small>{bn?'মন্ট্রিয়ল, কানাডা':'Montréal, Canada'}</small></div>
      <DemoBookmark bn={bn} name="Université de Montréal"/>
    </div>
    <small className="ft-caption"><LibraryBig size={16}/>{bn?'লাইব্রেরি · গবেষক ও প্রতিষ্ঠান':'Library · Researchers and institutions'}</small>
  </>;
}

function WritingExample({bn}:ExampleProps) {
  const [cited,set]=useState(false);
  return <div className="ft-page">
    <div className="ft-line"><strong>Manuscript Studio</strong><span><Download size={16}/>DOCX</span></div>
    <div className="ft-outline">
      <div><strong>{bn?'ভূমিকা':'Introduction'}</strong><span>{bn?'পদ্ধতি':'Methods'}</span><span>{bn?'ফলাফল':'Results'}</span></div>
      <article>
        <h3>{bn?'গভীর শিখন':'Deep learning'}</h3>
        <p aria-live="polite">{bn?'একাধিক স্তরে তথ্য থেকে বিভিন্ন বৈশিষ্ট্য শেখা যায়':'A model can learn patterns across many layers'}{cited&&<mark> (LeCun et al., 2015)</mark>}{bn?'।':'.'}</p>
        <button type="button" aria-pressed={cited} onClick={()=>set(!cited)}><Quote size={17}/>{cited?(bn?'তথ্যসূত্র সরান':'Remove citation'):(bn?'তথ্যসূত্র দিন':'Insert citation')}</button>
      </article>
    </div>
  </div>;
}

const journals = [
  ['PLOS ONE','PLOS','1932-6203','Multidisciplinary','বিভিন্ন বিষয়'],
  ['BMC Public Health','BMC','1471-2458','Public health','জনস্বাস্থ্য'],
] as const;
function JournalsExample({bn}:ExampleProps) {
  return <>
    <div className="ft-query"><Search size={19}/>{bn?'শিক্ষার্থীদের স্বাস্থ্য':'Student health'}</div>
    <div className="ft-books">{journals.map(([name,publisher,,en,bangla])=>
      <div key={name}><BookOpen size={30}/><strong>{name}</strong><span>{bn?bangla:en}</span><small>{publisher} · {bn?'উন্মুক্ত':'Open access'}</small></div>)}</div>
  </>;
}

function VenueExample({bn}:ExampleProps) {
  const [index,choose]=useState(0);
  const [,publisher,id]=journals[index];
  return <>
    <div className="ft-line">{journals.map(([name],i)=>
      <button key={name} type="button" aria-pressed={i===index} onClick={()=>choose(i)}>{name}</button>)}</div>
    <div className="ft-page" key={index} aria-live="polite">
      <div className="ft-line"><ShieldCheck size={25}/><strong>{journals[index][0]}</strong></div>
      {[[bn?'প্রকাশক':'Publisher',publisher],['ISSN',id],[bn?'পড়ার সুযোগ':'Access',bn?'উন্মুক্ত':'Open access']].map(([k,v])=>
        <div key={k} className="ft-line"><span>{k}</span><strong>{v}</strong></div>)}
    </div>
  </>;
}

// Static illustrations from the Atlas catalogue, never read as live deadlines.
function ConferenceExample({bn}:ExampleProps) {
  return <>
    <div className="ft-caption"><CalendarDays size={22}/>{bn?'জানুয়ারি ২০২৭ · বাংলাদেশ':'January 2027 · Bangladesh'}</div>
    {[
      ['21','২১','ICERIE 2027','Shahjalal University of Science and Technology',bn?'সিলেট':'Sylhet'],
      ['31','৩১','DUEIC 2027','University of Dhaka',bn?'ঢাকা':'Dhaka']
    ].map(([day,bDay,name,organizer,city])=><div className="ft-paper" key={day}>
      <strong className="ft-date">{bn?bDay:day}</strong>
      <div><strong>{name} · {city}</strong><small>{organizer}</small></div>
    </div>)}
  </>;
}

function ToolbarExample({bn}:ExampleProps) {
  const [quantity,change]=useState(3);
  const [style,set]=useState<'apa'|'ieee'>('apa');
  const [sample,format]=useState<Record<string,string>>();
  const [unavailable,fail]=useState(false);
  useEffect(()=>{
    let active=true;
    import('@/lib/reference-csl').then(({formatReferences})=>{
      if(!active)return;
      const selection=[{id:'sample',type:'article-journal' as const,title:'Deep learning',
        authors:[{family:'LeCun',given:'Yann'},{family:'Bengio',given:'Yoshua'},{family:'Hinton',given:'Geoffrey'}],
        date:'2015',journal:'Nature',volume:'521',pages:'436-444',source:'Example'}];
      format({apa:formatReferences('apa',selection).citation,ieee:formatReferences('ieee',selection).citation});
    }).catch(()=>{if(active)fail(true);});
    return ()=>{active=false;};
  },[]);
  const number=(n:number)=>n.toLocaleString(bn?'bn-BD':'en');
  return <div className="ft-tools">
    <div className="ft-page">
      <Quote size={25}/><strong>{bn?'তথ্যসূত্র ব্যবস্থাপনা':'Reference Manager'}</strong>
      <small>Deep learning · Nature</small>
      <output>{unavailable?(bn?'নমুনাটি খোলা যায়নি।':'Preview unavailable.'):(sample?.[style]??'…')}</output>
      <div className="ft-line">{(['apa','ieee'] as const).map(id=>
        <button type="button" key={id} disabled={!sample} onClick={()=>set(id)} aria-pressed={id===style}>{id.toUpperCase()}</button>)}</div>
    </div>
    <div className="ft-page">
      <Wallet size={25}/><strong>{bn?'গবেষণার বাজেট':'Research Budget'}</strong>
      <small>{bn?'উদাহরণ · ছাপানোর খরচ':'Example · printing costs'}</small>
      <output>{number(quantity)} × ৳{number(5)} = ৳{number(quantity*5)}</output>
      <div className="ft-line">
        <button type="button" disabled={quantity===1} onClick={()=>change(quantity-1)} aria-label={bn?'পাতা কমান':'Fewer pages'}><Minus size={18}/></button>
        <span>{number(quantity)}</span>
        <button type="button" disabled={quantity===99} onClick={()=>change(quantity+1)} aria-label={bn?'পাতা বাড়ান':'More pages'}><Plus size={18}/></button>
      </div>
    </div>
  </div>;
}

const examples = [
  [TopicExample,'Find something to research.','গবেষণার বিষয় বেছে নিন।','Explore ideas that match your interests.','আপনার আগ্রহের সঙ্গে মেলে এমন বিষয় দেখুন।','Find papers','গবেষণাপত্র খুঁজুন'],
  [PapersExample,'Find useful research papers.','কাজের গবেষণাপত্র খুঁজুন।','Search academic research and save papers to your Library.','গবেষণাপত্র খুঁজে লাইব্রেরিতে রাখুন।','Find researchers','গবেষক খুঁজুন'],
  [ScholarsExample,'Discover researchers.','গবেষকদের খুঁজে দেখুন।','Find researchers and universities working on topics you like.','আপনার পছন্দের বিষয়ে কোন গবেষক ও বিশ্ববিদ্যালয় কাজ করছেন দেখুন।','Writing','লেখালেখি'],
  [WritingExample,'Write your research.','গবেষণার লেখা শুরু করুন।','Draft, cite and organize your academic writing in one place.','এক জায়গায় খসড়া লিখুন, তথ্যসূত্র দিন ও লেখা সাজান।','Find journals','জার্নাল খুঁজুন'],
  [JournalsExample,'Find journals for your research.','গবেষণার জন্য জার্নাল খুঁজুন।','Discover journals that publish work related to your topic.','আপনার বিষয়ে কোন জার্নালে লেখা প্রকাশ হয় দেখুন।','Check publication venues','প্রকাশনার স্থান যাচাই করুন'],
  [VenueExample,'Check where you could publish.','কোথায় প্রকাশ করবেন তা যাচাই করুন।','Look up a journal or publication venue before submitting your work.','লেখা পাঠানোর আগে জার্নাল বা প্রকাশনার তথ্য দেখুন।','Conferences','সম্মেলন'],
  [ConferenceExample,'Discover research conferences.','গবেষণা সম্মেলন খুঁজুন।','Find events related to your research interests.','আপনার গবেষণার বিষয়ে আয়োজন খুঁজে নিন।','Research Toolbar','গবেষণার সরঞ্জাম'],
  [ToolbarExample,'Useful tools for your research.','গবেষণার দরকারি সরঞ্জাম।','Manage references and plan your research budget.','তথ্যসূত্র গুছিয়ে রাখুন ও গবেষণার বাজেট তৈরি করুন।','Choose a tool','সরঞ্জাম বেছে নিন'],
] as const;

type Props = {
  step:number; move:(step:number)=>void; back:()=>void; pause:()=>void;
  skip:()=>void; finish:(index:number)=>void; guided:boolean;
};

export default function FeatureTour({step,move,back,pause,skip,finish,guided}:Props) {
  const {bn,help}=useGuided();
  const heading=useRef<HTMLHeadingElement>(null);
  const [translation,set]=useState(false);
  const example=examples[step];
  const Demo=example?.[0];
  const title=example ? example[bn?2:1] : (bn?'এখন ঘুরে দেখুন।':"You're ready to explore.");
  useLayoutEffect(()=>{
    heading.current?.focus({preventScroll:true});
    heading.current?.closest('dialog')?.scrollTo(0,0);
  },[step]);
  return <AtlasDialog title={title} onClose={pause} closeLabel={bn?'পরে আবার দেখুন':'Pause tour'}>
    <section className="feature-tour guided-welcome" lang={bn?'bn-BD':'en'}>
      <div className="ft-inner">
        <div className="ft-top">
          <span><Compass size={20}/>{bn?'অ্যাটলাস পরিচিতি':'Atlas tour'}</span>
          {example&&<strong>{bn?(step+1).toLocaleString('bn-BD')+'/৮':(step+1)+'/8'}</strong>}
        </div>
        <h1 ref={heading} data-initial-focus tabIndex={-1}>{title}</h1>
        {example?<>
          <p>{example[bn?4:3]}{' '}{help&&<button type="button" lang="bn" aria-expanded={translation} onClick={()=>set(!translation)}>বাংলা সাহায্য</button>}</p>
          {help&&translation&&<p lang="bn">{example[2]} {example[4]}</p>}
          <div className="ft-stage" key={step}>
            <small>{bn?'নমুনা · কিছুই সংরক্ষিত হবে না':'Demo · Nothing is saved'}</small>
            <Demo bn={bn}/>
          </div>
        </>:<div className="ft-grid">{features.map(({en,bn:label,icon:Icon},i)=>
          <button className="gw-choice" key={en} type="button" onClick={()=>finish(i)}>
            <Icon size={22}/><span>{bn?label:en}
              {guided&&i===7&&<small>{bn?'ফোকাস স্টুডিওতে খুলুন':'Open in Focus Studio'}</small>}
            </span>
          </button>)}</div>}
        <div className="ft-controls">
          <button type="button" onClick={back}><ArrowLeft size={17}/>{bn?'পেছনে':'Back'}</button>
          {example?<><button type="button" onClick={skip}>{bn?'বাদ দিন':'Skip tour'}</button>
            <button className="gw-primary" type="button" onClick={()=>move(step+1)}>
              {(bn?'এরপর · ':'Next · ')+example[bn?6:5]}<ArrowRight size={18}/>
            </button></>:<button className="gw-primary" type="button" onClick={()=>finish(-1)}>
              <Check size={20}/>{bn?'রিসার্চ অ্যাটলাস দেখুন':'Explore Research Atlas'}
            </button>}
        </div>
      </div>
    </section>
  </AtlasDialog>;
}
