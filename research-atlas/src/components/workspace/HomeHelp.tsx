import { useRef, useState } from 'react';
import { BookOpen, CircleHelp, Compass, LifeBuoy, RotateCcw } from 'lucide-react';
import { useGuided } from '../guided/context';
import { StudyHelp } from '../guided/StudyHelp';
import { AtlasDialog } from '../shared/AtlasDialog';
import type { View } from './useAtlasNavigation';

export function HomeHelp({go,replay}:{go:(view:View)=>void; replay:()=>void}) {
  const {bn,help,t}=useGuided();
  const [panel,set]=useState<'menu'|'terms'|'about'>();
  const opener=useRef<HTMLButtonElement>(null);
  const label=bn?'সহায়তা':'Help';
  const close=()=>set(undefined);
  const about=bn?'গাইডেড এক্সপ্লোরার কীভাবে কাজ করে':'How Guided Explorer works';
  return <>
    <button type="button" ref={opener} className="icon-button clarity-help" aria-label={label} title={label} aria-haspopup="dialog" onClick={()=>set('menu')}><CircleHelp size={19}/><span>{label}</span></button>
    {panel==='terms'&&<StudyHelp view="overview" close={close}/>}
    {panel==='about'&&<AtlasDialog sheet title={about} closeLabel={bn?'বন্ধ করুন':'Close'} onClose={close}>
      <p>{bn?'একটি বিষয় বাছুন। অ্যাটলাস আপনার কাজ দেখে পরের ধাপ দেখাবে। উদাহরণ দেখে অনুশীলন করতে পারেন। আপনার অনুমতি ছাড়া অনুশীলনের উত্তর প্রকল্পে যোগ হবে না।':'Choose a topic. Atlas suggests the next step based on your work. You can try an example first. Practice answers only become part of your project when you confirm them.'}</p>
    </AtlasDialog>}
    {panel==='menu'&&<AtlasDialog title={label} sheet closeLabel={bn?'বন্ধ করুন':'Close'} onClose={close}>
      <div className="project-actions-list">
        <button className="button secondary" data-initial-focus onClick={()=>set('terms')} lang={bn||help?'bn-BD':'en'}><BookOpen size={18}/>{help?'বাংলা সাহায্য':bn?'সহজ ভাষায় বুঝুন':'Research terms'}</button>
        <button className="button secondary" onClick={()=>{close();requestAnimationFrame(()=>{opener.current?.focus();replay()})}}><RotateCcw size={18}/>{bn?'নির্দেশনা আবার দেখুন':'Replay walkthrough'}</button>
        <button className="button secondary" onClick={()=>set('about')}><Compass size={18}/>{about}</button>
        <button className="button secondary" onClick={()=>go('support')}><LifeBuoy size={18}/>{bn?'সহায়তার জন্য যোগাযোগ করুন':'Contact support'}</button>
        <div className="button-row">{(['privacy','terms'] as const).map(view=><button key={view} className="text-button" onClick={()=>go(view)}>{t(view==='terms'?'Terms':'Privacy & data')}</button>)}</div>
      </div>
    </AtlasDialog>}
  </>;
}
