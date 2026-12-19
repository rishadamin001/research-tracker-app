import {createContext, useContext,useMemo,useRef,useState,type ReactNode} from 'react';
import {defaultGuided,guidedKey,readGuided,navCopy,message,type GuidedPrefs} from '@/lib/guided';
import {Languages} from 'lucide-react';
import {AtlasDialog} from '../shared/AtlasDialog';
import './guided.css';
export type {GuidedPrefs};
type Change=(v:Partial<GuidedPrefs>)=>void;
type Context={prefs:GuidedPrefs;change:Change; bn:boolean;help:boolean;active:boolean;enabled:boolean;languageControl:ReactNode; edit:()=>void;finish:(goal?:string)=>void;close:()=>void; t:(value:string)=>string};
export const GuidedContext=createContext<Context>({prefs:defaultGuided,change:()=>{},bn:false,help:false,active:false,enabled:false,languageControl:null,edit:()=>{},finish:()=>{},close:()=>{},t:v=>v});
export function useGuided(){return useContext(GuidedContext);}
export function usePersonalization(scope:string,enabled:boolean,theme:GuidedPrefs['appearance'],route:(goal:string)=>void) {
  const original=useMemo(()=>readGuided(scope,theme),[scope,theme]);
  const [local,setLocal]=useState<{scope:string;prefs:GuidedPrefs}>();
  const [failed,setFailed]=useState(false);
  const [editing,setEditing]=useState('');
  const prefs=scope===local?.scope?local.prefs:original;
  const bn=enabled&&prefs.language==='bn',help=enabled&&prefs.language==='en-with-bn-help';
  // Write only in response to an explicit choice. A ref keeps multiple changes
  // in the same event together without writing from a React state updater.
  const pending=useRef<{scope:string;value:GuidedPrefs}|undefined>(undefined);
  const change:Change=patch=>{
    const next={...(pending.current?.scope===scope?pending.current.value:prefs),...patch};
    pending.current={scope,value:next};
    setLocal({scope,prefs:next});
    try {localStorage.setItem(guidedKey+':'+scope,JSON.stringify(next));setFailed(false);}
    catch {setFailed(true);}
  };
  const close=()=>{change({status:prefs.step===0?'skipped':'paused'});setEditing('');};
  const finish=(goal='explore')=>{change({goal,status:'done',step:1});setEditing('');route(goal);};
  const active=enabled&&prefs.status!=='new';
  const value:Context={prefs:enabled?prefs:defaultGuided,change,enabled,bn,help,active,close,finish,
    edit:()=>{change({step:prefs.step||1,status:'paused'});setEditing(scope);},
    languageControl:enabled?<Language/>:null,t:v=>bn&&Object.hasOwn(navCopy,v)?navCopy[v as keyof typeof navCopy]:v};
  return {value,editing:enabled&&editing===scope,warning:enabled&&failed?message('storage',bn,{}):''};
}

export function Language(){
 const {prefs,bn,change,active}=useGuided();
 const [show,setShow]=useState(false);
 const label=bn?'বাংলা':prefs.language==='easy-en'?'EN':'EN + বাংলা';
 return <><button type="button" aria-label={(bn?'ভাষা বদলান':'Change language')+' · '+label} className="button secondary guided-language" onClick={()=>setShow(true)}><Languages size={18}/><span>{label}</span></button>
 {show&&<AtlasDialog sheet closeLabel={bn?'বন্ধ করুন':undefined} title={bn?'ভাষা বেছে নিন':'Choose a language'} onClose={()=>setShow(false)}>
  {(['easy-en','en-with-bn-help','bn'] as const).map((language,i)=><button key={language} className="button secondary guided-lang-choice" aria-pressed={language===prefs.language} onClick={()=>{change({language,...(!active?{status:'skipped'}:{})});setShow(false);}}>{['Easy English','English + বাংলা সাহায্য','বাংলা · পরীক্ষামূলক'][i]}</button>)}
  <p lang="bn">কিছু সরঞ্জাম ও নির্দেশনা এখনও ইংরেজিতে আছে। আপনার লেখা ও প্রকাশিত গবেষণাপত্রের ভাষা বদলাবে না।</p>
 </AtlasDialog>}</>;
}
