import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, BriefcaseBusiness, Check, Compass,
  Cog, FlaskConical, Globe, HeartPulse, Languages, Leaf,
  Monitor, Moon, Palette, PencilLine, Scale, Sun, Users,
  GraduationCap, Code2, type LucideIcon,
} from 'lucide-react';
import { useGuided, type GuidedPrefs } from './context';
import { WelcomeArt } from './WelcomeArt';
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
function Choice({ current, choose, children, mark, lang }: { current?:boolean; choose:()=>void; children:ReactNode; mark?:ReactNode; lang?:string }) {
  return <button type="button" className="gw-choice" lang={lang} onClick={choose} aria-pressed={current}>
    {mark}<span>{children}</span>
    {current ? <Check aria-hidden="true" size={18}/> : current===undefined && <ArrowRight aria-hidden="true" size={18}/>}
  </button>;
}

export function Welcome({finish,close,editing}: {finish:()=>void;close:()=>void;editing:boolean}) {
  const {prefs,bn,help,change}=useGuided();
  // Positions saved in the earlier profile wizard open the corresponding optional group.
  const step=prefs.step>=3?2:prefs.step;
  const heading=useRef<HTMLHeadingElement>(null);
  const [hint,setHint]=useState(false);
  const [institution,setInstitution]=useState(true);
  const move=(step:number)=>{setHint(false);change({step});};
  const subjects=welcomeAreas.find(a=>a.id===prefs.area)?.subjects;
  useLayoutEffect(()=>{
    if (!step) return;
    heading.current?.focus({preventScroll:true});
    heading.current?.closest('dialog')?.scrollTo(0,0);
  },[step]);
  const start=bn?'টিউটোরিয়াল শুরু করুন':'Start Tutorial';
  return <section className="guided-welcome" lang={bn?'bn-BD':'en'}>
    {step===0 ? <div className="gw-intro">
      <div>
        <span className="gw-kicker"><Compass size={18}/>Research Atlas</span>
        <h1>{bn?'আসুন, ঘুরে দেখি।':'Welcome to Research Atlas'}</h1>
        <p>{bn?'আটটি কাজ দেখুন। তারপর বেছে নিন কোথা থেকে শুরু করবেন।':'See eight useful tools, then choose where to start.'}</p>
        <div className="gw-quick">
          {languages.map(([key,Icon,name])=><button key={key} type="button" data-initial-focus={key===prefs.language?'':undefined} lang={key==='bn'?'bn-BD':'en'}
            onClick={()=>{change({language:key});move(1);}}>
            <Icon size={19} aria-hidden="true"/>{name}<ArrowRight size={16} aria-hidden="true"/>
          </button>)}
        </div>
        <div className="gw-start">
          <button type="button" onClick={()=>move(1)}>{bn?'আগে নিজের পছন্দ সাজান':'Personalize first'}</button>
          <button type="button" aria-label={bn?undefined:'Explore Freely · Explore without setup'} onClick={close}>{bn?'সেটআপ ছাড়াই দেখুন':'Explore without setup'}</button>
        </div>
        <button type="button" className="gw-tour" onClick={finish}><BookOpen size={17}/>{start}</button>
      </div>
      <WelcomeArt />
    </div> : <div className="gw-body" key={step}>
      <div className="gw-top">
        {(!editing||step>1)&&<button type="button" onClick={()=>move(step-1)}><ArrowLeft size={17}/>{bn?'পেছনে':'Back'}</button>}
        <span className="gw-kicker"><Compass size={18}/>Research Atlas</span>
        <button type="button" onClick={close}>{bn?'পরে শেষ করব':'Finish later'}</button>
      </div>
      <h1 tabIndex={-1} data-initial-focus ref={heading}>{step===1?(bn?'ভাষা ও চেহারা':'Language and appearance'):(bn?'পড়াশোনা · ঐচ্ছিক':'Academic profile · optional')}</h1>
      {step===1 ? <>
        <div className="gw-inline">{languages.map(([key,Icon,name])=>
          <Choice key={key} choose={()=>change({language:key})} current={prefs.language===key} lang={key==='bn'?'bn':'en'} mark={<Icon size={20}/>}>
            {name}
          </Choice>)}
          {help&&<button type="button" lang="bn" aria-expanded={hint} onClick={()=>setHint(!hint)}>বাংলা সাহায্য</button>}
        </div>
        {help&&hint&&<p lang="bn">ভাষা ও রং পরে আবার বদলাতে পারবেন।</p>}
        <div className="gw-trio gw-themes">{appearance.map(([key,Icon,en,bangla])=>
          <Choice key={key} choose={()=>change({appearance:key})} current={prefs.appearance===key}
            mark={<span className="gw-preview" data-look={key} aria-hidden="true"><i/><i/><i/></span>}>
            <Icon size={18}/>{bn?bangla:en}
          </Choice>)}</div>
        <div className="gw-palettes">{palettes.map(([key,en,bangla])=>
          <Choice key={key} choose={()=>change({palette:key})} current={prefs.palette===key}
            mark={<i className="gw-swatch" aria-hidden="true" data-swatch={key}/>}>{bn?bangla:en}</Choice>)}</div>
      </> : <div className="gw-profile">
        <div>{institution?<WelcomeUniversity next={()=>setInstitution(false)}/>:<button type="button" onClick={()=>setInstitution(true)}>{bn?'বিশ্ববিদ্যালয় বেছে নিন':'Choose a university'}</button>}</div>
        <div className="gw-fields">
          <label>{bn?'পড়াশোনার ক্ষেত্র':'Study area'}
            <select value={prefs.area} onChange={e=>change({area:e.target.value as GuidedPrefs['area']})}>
              <option value="">{bn?'বেছে নিন':'Choose an area'}</option>
              {welcomeAreas.map(({id,label})=><option key={id} value={id}>{label[bn?1:0]}</option>)}
            </select>
          </label>
          <label>{bn?'বিভাগ বা বিষয়':'Department or subject'}
            <input maxLength={120} value={prefs.department} onChange={e=>change({department:e.target.value})}/>
          </label>
          {!!subjects?.length&&<div className="gw-inline">{subjects.map(pair=><button type="button" key={pair[0]} aria-pressed={pair.includes(prefs.department)} onClick={()=>change({department:pair[bn?1:0]})}>{pair[bn?1:0]}</button>)}</div>}
          <label>{bn?'গবেষণার অভিজ্ঞতা':'Research experience'}
            <select value={prefs.experience} onChange={e=>change({experience:e.target.value as GuidedPrefs['experience']})}>
              <option value="">{bn?'পরে বেছে নেব':'Choose later'}</option>
              {experience.map(([id,en,bangla])=><option key={id} value={id}>{bn?bangla:en}</option>)}
            </select>
          </label>
        </div>
      </div>}
      <div className="gw-footer">
        {step===1&&<button type="button" onClick={()=>move(2)}><GraduationCap size={18}/>{bn?'পড়াশোনা · ঐচ্ছিক':'Academic profile · optional'}</button>}
        <button className="gw-primary" type="button" onClick={finish}>{editing?(bn?'সম্পন্ন':'Done'):start}<ArrowRight size={18}/></button>
      </div>
    </div>}
  </section>;
}
