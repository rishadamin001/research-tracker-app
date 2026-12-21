import {useGuided} from '../guided/context';
import './appearance.css';
import { palettes } from '../guided/Welcome';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { defaultPreferences, type Preferences } from '@/lib/preferences';

export function WorkspacePreferences({ value, onChange, onReplayTutorials }: {
  value: Preferences;
  onReplayTutorials: () => void;
  onChange: (patch: Partial<Preferences>) => void;
}) {
  const {bn,enabled,edit,change,prefs,languageControl}=useGuided();

  return <>
    <header className="section-intro">
      <span className="section-symbol"><SlidersHorizontal aria-hidden="true" /></span>
      <div><p className="eyebrow">{bn?"কাজের পরিবেশ":"WORKSPACE SETTINGS"}</p><h1>{bn?"অ্যাটলাস সাজান নিজের মতো":"Make Atlas yours"}</h1><p>{bn?"এই ডিভাইসে কাজ ও গবেষণাপত্র কীভাবে দেখবেন তা বেছে নিন।":"Adjust how research tasks and saved papers appear on this device."}</p></div>
    </header>
    {enabled && <section className="panel atlas-appearance">
      <div className="appearance-row"><h2>{bn?'ভাষা':'Language'}</h2>{languageControl}</div>
      <fieldset><legend>{bn?'লেখার আকার':'Font size'}</legend>
        {(['small','standard','large'] as const).map((textSize,i)=><button type="button" key={textSize}
          className="button secondary" aria-pressed={(value.textSize??'standard')===textSize}
          onClick={()=>onChange({textSize})}>
          <span aria-hidden="true" style={{fontSize:[.9,1,1.14][i]+'em'}}>{bn?'অ':'Aa'}</span>
          {(bn?['ছোট','সাধারণ','বড়']:['Small','Standard','Large'])[i]}
        </button>)}
      </fieldset>
      <fieldset><legend>{bn?'রং':'Colors'}</legend>
        {palettes.map(([palette,en,bd])=><button key={palette} type="button" aria-pressed={prefs.palette===palette}
          className="button secondary" onClick={()=>change({palette,status:prefs.status==='new'?'skipped':prefs.status})}>
          <span className="palette-chip" data-swatch={palette} aria-hidden="true"/>{bn?bd:en}
        </button>)}
      </fieldset>
      <div className="appearance-row"><div><h2>{bn?'শিক্ষার তথ্য':'Academic profile'}</h2>
        <span>{[prefs.university,prefs.department].filter(Boolean).join(' · ')}</span></div>
        <button type="button" className="button secondary" aria-haspopup="dialog" onClick={()=>edit(2)}>{bn?'তথ্য সম্পাদনা':'Edit academic profile'}</button></div>
    </section>}
    <div className="settings-grid">
      <section className="panel">
        <h2>{bn?"চেহারা":"Appearance"}</h2>
        <label className="field"><span>{bn?"কাজের ধরন":"Workspace mode"}</span><select value={value.interfaceMode ?? 'guided'} onChange={event => onChange({ interfaceMode: event.target.value as Preferences['interfaceMode'] })}><option value="guided">{bn?"ধাপে ধাপে শিখুন":"Guided Explorer"}</option><option value="expert">Focus Studio</option></select></label>
        <label className="field">
          <span>{bn?"রঙের ধরন":"Color theme"}</span>
          <select value={value.theme} onChange={event => onChange({ theme: event.target.value as Preferences['theme'] })}>
            <option value="light">{bn?"হালকা":"Light"}</option><option value="dark">{bn?"গাঢ়":"Dark"}</option><option value="system">{bn?"ডিভাইস অনুযায়ী":"Match this device"}</option>
          </select>
        </label>
        <label className="field">
          <span>{bn?"লেখা ও বোতামের ফাঁক":"Layout density"}</span>
          <select value={value.density} onChange={event => onChange({ density: event.target.value as Preferences['density'] })}>
            <option value="comfortable">{bn?"খোলামেলা":"Comfortable"}</option><option value="compact">{bn?"ঘন":"Compact"}</option>
          </select>
        </label>
        {enabled&&<h3>{bn?"সহজে ব্যবহার":"Accessibility"}</h3>}
        <label className="field">
          <span>{bn?"পাতা বদলের অ্যানিমেশন":"Section transitions"}</span>
          <select value={value.motion} onChange={event => onChange({ motion: event.target.value as Preferences['motion'] })}>
            <option value="system">{bn?"ডিভাইসের সেটিং অনুযায়ী":"Follow device motion settings"}</option><option value="off">{bn?"বন্ধ":"Off"}</option>
          </select>
        </label>
      </section>
      <section className="panel">
        <h2>{bn?'ব্যবহার ও সহায়তা':'Display and help'}</h2>
        <label className="preference-check"><input type="checkbox" checked={value.autoTours !== false} onChange={event => onChange({ autoTours: event.target.checked })} /> {bn?"শেখার সময় টিউটোরিয়াল প্রস্তাব করুন":"Offer tutorials in Guided Explorer"}</label>
        <label className="preference-check"><input type="checkbox" checked={value.contextHelp !== false} onChange={event => onChange({ contextHelp: event.target.checked })} /> {bn?"কাজ অনুযায়ী পরামর্শ দেখান":"Show contextual guidance"}</label>
        <button className="button secondary" type="button" onClick={onReplayTutorials}><RotateCcw size={16} aria-hidden="true"/>{bn?"সব টিউটোরিয়াল আবার দেখুন":"Replay All Tutorials"}</button>
        <button className="button secondary" onClick={() => onChange({ ...defaultPreferences, compactResults: undefined })}><RotateCcw size={16} />{bn?"প্রদর্শনের আগের সেটিং ফিরিয়ে আনুন":"Restore display defaults"}</button>
      {enabled&&<p><a href="#privacy">{bn?'অফলাইন তথ্য ও ব্যাকআপ':'Offline data and backups'}</a></p>}
      </section>
    </div>
  </>;
}
