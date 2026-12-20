import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, BriefcaseBusiness, Check, CircleHelp, Compass,
  Cog, FileQuestion, FlaskConical, FolderOpen, Globe, HeartPulse, Languages, Leaf,
  Lightbulb, Monitor, Moon, Palette, PencilLine, RotateCcw, Scale, Search, Sun, Users,
  GraduationCap, Code2, type LucideIcon,
} from 'lucide-react';
import { useGuided, type GuidedPrefs } from './context';
import { WelcomeArt, ExperienceArt } from './WelcomeArt';
import { WelcomeUniversity } from './WelcomeUniversity';
import './Welcome.css';

type Copy = readonly [string,string];
type Area = { id:GuidedPrefs['area']; label:Copy; icon:LucideIcon; subjects:readonly Copy[] };
export const welcomeAreas:Area[] = [
  { id:'business', label:['Business','ব্যবসায় শিক্ষা'], icon:BriefcaseBusiness, subjects:[['Accounting','হিসাববিজ্ঞান'],['Marketing','বিপণন'],['Finance','ফিন্যান্স'],['Management','ব্যবস্থাপনা']] },
  { id:'computing', label:['Computer Science','কম্পিউটার বিজ্ঞান'], icon:Code2, subjects:[['Information Systems','তথ্যব্যবস্থা'],['Computer Science and Engineering','কম্পিউটার বিজ্ঞান ও প্রকৌশল'],['Software Engineering','সফটওয়্যার প্রকৌশল'],['Data Science','ডেটা সায়েন্স']] },
  { id:'engineering', label:['Engineering','প্রকৌশল'], icon:Cog, subjects:[['Electrical and Electronic Engineering','তড়িৎ ও ইলেকট্রনিক প্রকৌশল'],['Civil Engineering','পুরকৌশল'],['Mechanical Engineering','যন্ত্রকৌশল']] },
  { id:'science', label:['Science','বিজ্ঞান'], icon:FlaskConical, subjects:[['Physics','পদার্থবিজ্ঞান'],['Chemistry','রসায়ন'],['Mathematics','গণিত'],['Biology','জীববিজ্ঞান'],['Statistics','পরিসংখ্যান']] },
  { id:'health', label:['Health','স্বাস্থ্য'], icon:HeartPulse, subjects:[['Public Health','জনস্বাস্থ্য'],['Medicine','চিকিৎসাবিজ্ঞান'],['Pharmacy','ফার্মেসি'],['Nursing','নার্সিং']] },
  { id:'social', label:['Social Sciences','সামাজিক বিজ্ঞান'], icon:Users, subjects:[['Sociology','সমাজবিজ্ঞান'],['Economics','অর্থনীতি'],['Psychology','মনোবিজ্ঞান'],['Education','শিক্ষা']] },
  { id:'humanities', label:['Arts and Humanities','কলা ও মানবিক'], icon:Palette, subjects:[['Bangla','বাংলা'],['English','ইংরেজি'],['History','ইতিহাস'],['Fine Arts','চারুকলা']] },
  { id:'law', label:['Law','আইন'], icon:Scale, subjects:[['Law','আইন'],['Criminology','অপরাধবিজ্ঞান'],['International Law','আন্তর্জাতিক আইন']] },
  { id:'environment', label:['Environment and Agriculture','পরিবেশ ও কৃষি'], icon:Leaf, subjects:[['Environmental Science','পরিবেশবিজ্ঞান'],['Agriculture','কৃষি'],['Fisheries','মৎস্যবিজ্ঞান']] },
  { id:'other', label:['Something else','অন্য কিছু'], icon:PencilLine, subjects:[] },
];

const goals = [
  ['learn',GraduationCap,'Learn research from the beginning','শুরু থেকে গবেষণা শিখুন'],
  ['topic',Lightbulb,'Find a research topic','গবেষণার বিষয় খুঁজুন'],
  ['question',FileQuestion,'Make a research question','গবেষণার প্রশ্ন তৈরি করুন'],
  ['papers',Search,'Find research papers','গবেষণাপত্র খুঁজুন'],
  ['projects',FolderOpen,'Work on an existing project','আগের প্রকল্পে কাজ করুন'],
  ['publish',BookOpen,'Find somewhere to publish','কোথায় প্রকাশ করবেন তা খুঁজুন'],
  ['explore',Compass,'Just explore','ঘুরে দেখুন'],
] as const;
const appearance = [
  ['light',Sun,'Light','হালকা'],['dark',Moon,'Dark','গাঢ়'],['system',Monitor,'Match my device','ডিভাইস অনুযায়ী'],
] as const;
export const palettes = [
  ['teal','Atlas Teal','অ্যাটলাস টিল'],['blue','Ocean Blue','সমুদ্র নীল'],['forest','Forest Green','বন সবুজ'],['purple','Soft Purple','হালকা বেগুনি'],
] as const;
const experience = [
  ['first','This is my first time.','এবারই প্রথম।'],
  ['class',"I've done a class project.",'ক্লাসের জন্য একটি প্রকল্প করেছি।'],
  ['research',"I've worked on research before.",'আগেও গবেষণা করেছি।'],
] as const;
const languages = [
  ['easy-en',Globe,'Easy English','Simple words and short examples.'],
  ['en-with-bn-help',Languages,'English + বাংলা help','ইংরেজির পাশে প্রয়োজনে বাংলায় ব্যাখ্যা নিন।'],
  ['bn',BookOpen,'বাংলা · পরীক্ষামূলক','অনুবাদের প্রাথমিক সংস্করণ। কিছু অংশ এখনো ইংরেজিতে আছে।'],
] as const;
export const welcomeTitles = [
  ['Your research journey starts here.','এখানেই শুরু আপনার গবেষণার যাত্রা।'],
  ['How would you like us to explain things?','কোন ভাষায় শিখতে চান?'],
  ['How should Research Atlas look?','Research Atlas কেমন দেখতে চান?'],
  ['Where do you study?','আপনি কোথায় পড়েন?'],
  ['What do you study?','কী নিয়ে পড়ছেন?'],
  ['What is your department or subject?','আপনার বিভাগ বা বিষয় কী?'],
  ['Have you done research before?','আগে কখনো গবেষণা করেছেন?'],
  ['What would you like to do first?','প্রথমে কী করতে চান?'],
] as const;
const hints:Copy[] = [
  ["You don't need any research experience. We'll guide you one step at a time.",'গবেষণার অভিজ্ঞতা না থাকলেও চলবে। আমরা আপনাকে ধাপে ধাপে সাহায্য করব।'],
  ['You can change this anytime.','যেকোনো সময় ভাষা বদলাতে পারবেন।'],
  ['Try a look for Guided Explorer.','গাইডেড এক্সপ্লোরারের জন্য রং বেছে দেখুন।'],
  ["We'll use this to suggest more relevant examples.",'আপনার পরিচিত পরিবেশ থেকে উদাহরণ দিতে এটি কাজে লাগবে।'],
  ['Choose an area for examples. You can research any topic.','উদাহরণের জন্য একটি ক্ষেত্র বাছুন। গবেষণা যেকোনো বিষয়ে করতে পারবেন।'],
  ['Pick a common subject or type your own.','কিছু সাধারণ বিষয় দেওয়া আছে। চাইলে নিজের বিষয় লিখুন।'],
  ['This helps us decide how much to explain. All tools stay available.','কতটা ব্যাখ্যা দরকার তা বুঝতে এটি কাজে লাগবে। সব সুবিধাই ব্যবহার করতে পারবেন।'],
  ['Choose a starting point. You can always switch later.','কোথা থেকে শুরু করবেন বেছে নিন। পরে বদলাতে পারবেন।'],
];

function Choice({ current, choose, children, mark, lang }: { current?:boolean; choose:()=>void; children:ReactNode; mark?:ReactNode; lang?:string }) {
  return <button type="button" className="gw-choice" lang={lang} onClick={choose} aria-pressed={current}>
    {mark}<span>{children}</span>
    {current ? <Check aria-hidden="true" size={18}/> : current===undefined && <ArrowRight aria-hidden="true" size={18}/>}
  </button>;
}

function SubjectPicker({ next }: {next:()=>void}) {
  const {prefs,change,bn}=useGuided();
  const [query,setQuery] = useState('');
  const pool = welcomeAreas.flatMap(area=>area.subjects);
  const choices = welcomeAreas.find(a=>a.id===prefs.area)?.subjects;
  const term=query.trim().toLowerCase();
  const matches = term ? pool.filter(pair=>pair.some(label=>label.toLowerCase().includes(term))) : choices?.length ? choices : pool;
  return <div className="gw-fields">
    <label>{bn?'বিষয় খুঁজুন বা লিখুন':'Search or enter a subject'}
      <input type="text" maxLength={120} value={prefs.department} onChange={event=>{
        change({department:event.target.value});
        setQuery(event.target.value);
      }}/>
    </label>
    <div className="gw-inline">
      {matches.slice(0,6).map(pair=><button type="button" key={pair[0]} aria-pressed={pair.includes(prefs.department)} onClick={()=>{
        change({department:pair[bn?1:0]});setQuery('');
      }}>{pair[bn?1:0]}</button>)}
    </div>
    <button type="button" onClick={()=>{change({department:''});next();}}><CircleHelp size={17}/>{bn?'এখনো নিশ্চিত নই':"I'm not sure"}</button>
  </div>;
}

export function Welcome({finish,close,editing,tour}: {finish:(goal?:string)=>void;close:()=>void;editing:boolean;tour?:()=>void}) {
  const {prefs,bn,help,change}=useGuided();
  const t=(copy:Copy)=>copy[bn?1:0];
  const step=welcomeTitles[prefs.step] ? prefs.step : 0;
  const heading=useRef<HTMLHeadingElement>(null);
  const [quick,setQuick]=useState<0|1>();
  const [showHint,setShowHint]=useState(false);
  const move=(step:number)=>{setShowHint(false);change({step});};
  const next=()=>move(step+1);
  const done=(goal:string)=>{change({goal});finish(goal);};
  const initialTour=Boolean(tour);
  useLayoutEffect(()=>{
    if (!step && initialTour) return;
    const title=heading.current;
    title?.focus({preventScroll:true});
    title?.closest('dialog')?.scrollTo(0,0);
  },[step,initialTour]);

  return <section className="guided-welcome" lang={bn?'bn-BD':'en'}>
    {step===0 ? <div className="gw-intro">
      <div>
        <span className="gw-kicker"><Compass size={18}/>{bn?'গাইডেড এক্সপ্লোরার':'Guided Explorer'}</span>
        <h1 ref={heading} tabIndex={-1}>{t(welcomeTitles[0])}</h1>
        <p>{bn?'ভাষা বেছে নিয়ে এখনই শুরু করুন।':'Choose a language to get started.'}</p>
        <div className="gw-quick">
          {languages.map(([key,Icon,name])=><button key={key} type="button" data-initial-focus={key===prefs.language?'':undefined} lang={key==='bn'?'bn-BD':'en'}
            onClick={()=>{change({language:key});setQuick(0);move(7);}}>
            <Icon size={19} aria-hidden="true"/>{name}<ArrowRight size={16} aria-hidden="true"/>
          </button>)}
        </div>
        <div className="gw-start">
          <button type="button" onClick={next}>{bn?'আগে নিজের পছন্দ সাজান':'Personalize first'}</button>
          <button type="button" aria-label={bn?undefined:'Explore Freely · Explore without setup'} onClick={close}>{bn?'সেটআপ ছাড়াই দেখুন':'Explore without setup'}</button>
        </div>
        {tour && <button type="button" className="gw-tour" onClick={tour}><BookOpen size={17}/>{bn?'টিউটোরিয়াল শুরু করুন':'Start Tutorial'}</button>}
      </div>
      <WelcomeArt />
    </div> : <div className="gw-body" key={step}>
      <div className="gw-top">
        <button type="button" onClick={()=>move(step===7 && quick!==undefined ? quick : step-1)}><ArrowLeft size={17}/>{bn?'পেছনে':'Back'}</button>
        <span className="gw-kicker"><Compass size={18}/>{bn?'গাইডেড এক্সপ্লোরার':'Guided Explorer'}</span>
        <button type="button" onClick={close}>{editing ? (bn?'বন্ধ করুন':'Close') : (bn?'পরে শেষ করব':'Finish later')}</button>
      </div>
      <h1 tabIndex={-1} data-initial-focus ref={heading}>{t(welcomeTitles[step])}</h1>
      <p>{t(hints[step])} {help && <button type="button" lang="bn" aria-expanded={showHint} onClick={()=>setShowHint(!showHint)}>বাংলা সাহায্য</button>}</p>
      {help && showHint && <p lang="bn">{welcomeTitles[step][1]} {hints[step][1]}</p>}
      {step===1 && <div className="gw-trio gw-languages">{languages.map(([key,Icon,name,description])=>
        <Choice key={key} choose={()=>change({language:key})} current={prefs.language===key} lang={key==='bn'?'bn':'en'} mark={<Icon size={26}/>}>
          {name}<small lang={key==='easy-en'?'en':'bn'}>{description}</small>
        </Choice>)}</div>}
      {step===2 && <>
        <div className="gw-trio gw-themes">{appearance.map(([key,Icon,en,bangla])=>
          <Choice key={key} choose={()=>change({appearance:key})} current={prefs.appearance===key}
            mark={<span className="gw-preview" data-look={key} aria-hidden="true"><i/><i/><i/></span>}>
            <Icon size={18}/>{bn?bangla:en}
          </Choice>)}</div>
        <div className="gw-top"><strong>{bn?'রং':'Color style'}</strong>
          <button type="button" onClick={()=>change({appearance:'system',palette:'teal'})}><RotateCcw size={16}/>{bn?'আগের রং ও থিমে ফিরুন':'Restore default'}</button>
        </div>
        <div className="gw-palettes">{palettes.map(([key,en,bangla])=>
          <Choice key={key} choose={()=>change({palette:key})} current={prefs.palette===key}
            mark={<i className="gw-swatch" aria-hidden="true" data-swatch={key}/>}>{bn?bangla:en}</Choice>)}</div>
      </>}
      {step===3 && <WelcomeUniversity next={next}/>}
      {step===4 && <div className="gw-grid">{welcomeAreas.map(({id,label,icon:Icon})=>
        <Choice key={id} current={prefs.area===id} choose={()=>change({area:id})} mark={<Icon size={22}/>}>{t(label)}</Choice>)}</div>}
      {step===5 && <SubjectPicker next={next}/>}
      {step===6 && <>
        <div className="gw-trio">{experience.map(([id,en,bangla],index)=>
          <Choice key={id} current={prefs.experience===id} choose={()=>change({experience:id})} mark={<ExperienceArt stage={index}/>}>{bn?bangla:en}</Choice>)}</div>
        <button type="button" onClick={()=>{change({experience:''});next();}}>{bn?'পরে বেছে নেব':'Let me choose later'}</button>
      </>}
      {step===7 && <div className="gw-grid">{goals.map(([id,Icon,en,bangla])=>
        <Choice key={id} choose={()=>done(id)} mark={<Icon size={22}/>}>{bn?bangla:en}</Choice>)}</div>}
      <div className="gw-footer">
        <button type="button" onClick={()=>step===7 ? done('explore') : next()}>{bn?'এখন বাদ দিন':'Skip for now'}</button>
        {step===1 && <button type="button" onClick={()=>{setQuick(1);move(7);}}>{bn?'এখনই শুরু করুন':'Start now'}</button>}
        {step<7 && <button className="gw-primary" type="button" onClick={()=>{setQuick(undefined);next();}}>{bn?'এগিয়ে যান':'Continue'}<ArrowRight size={18}/></button>}
      </div>
    </div>}
  </section>;
}
