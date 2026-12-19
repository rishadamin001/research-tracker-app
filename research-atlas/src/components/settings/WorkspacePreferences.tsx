import {useGuided} from '../guided/context';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { defaultPreferences, type Preferences } from '@/lib/preferences';

export function WorkspacePreferences({ value, onChange, onReplayTutorials }: {
  value: Preferences;
  onReplayTutorials: () => void;
  onChange: (patch: Partial<Preferences>) => void;
}) {
  const {bn,active,help,edit,change,prefs}=useGuided();

  return <>
    <header className="section-intro">
      <span className="section-symbol"><SlidersHorizontal aria-hidden="true" /></span>
      <div><p className="eyebrow">{bn?"কাজের পরিবেশ":"WORKSPACE SETTINGS"}</p><h1>{bn?"অ্যাটলাস সাজান নিজের মতো":"Make Atlas yours"}</h1><p>{bn?"এই ডিভাইসে কাজ ও গবেষণাপত্র কীভাবে দেখবেন তা বেছে নিন।":"Adjust how research tasks and saved papers appear on this device."}</p></div>
    </header>
    {active && <section className="panel">
      <h2>{bn?'বিশ্ববিদ্যালয় ও বিষয়':'University and subject'}</h2>
      {help&&<p lang="bn">যেটি বদলাতে চান সেটি বেছে নিন। রঙের পরিবর্তন সঙ্গে সঙ্গে দেখতে পাবেন।</p>}
      <p>{[prefs.university,prefs.department].filter(Boolean).join(' · ')}</p>
      <div className="button-row">{[
        [2,bn?'রং বাছুন':'Preview colors'],[3,bn?'বিশ্ববিদ্যালয়':'University'],[4,bn?'বিষয়':'Subject'],[6,bn?'অভিজ্ঞতা':'Experience'],[7,bn?'লক্ষ্য':'Goal'],
      ].map(([step,label])=><button key={step} type="button" aria-haspopup="dialog" className="button secondary" onClick={()=>{edit();change({step:Number(step)});}}>{label}</button>)}</div>
    </section>}
    <div className="settings-grid">
      <section className="panel">
        <h2>{bn?"চেহারা":"Appearance"}</h2>
        <label className="field"><span>{bn?"কাজের ধরন":"Workspace mode"}</span><select value={value.interfaceMode ?? 'guided'} onChange={event => onChange({ interfaceMode: event.target.value as Preferences['interfaceMode'] })}><option value="guided">{bn?"ধাপে ধাপে শিখুন":"Guided Explorer"}</option><option value="expert">Focus Studio</option></select></label>
        <p>{bn?"ধাপে ধাপে শিখতে উদাহরণসহ কয়েকটি করে প্রশ্ন পাবেন। Focus Studio-তে প্রকল্প, পাণ্ডুলিপি ও সম্মেলনের সময়সীমা আগে দেখবেন। বদলালেও উত্তর, উৎস ও সিদ্ধান্ত একই থাকবে।":"Guided Explorer shows one small group of questions at a time with examples. Focus Studio prioritizes projects, manuscripts and conference deadlines. Switching preserves the same project answers, sources and decisions."}</p>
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
        {active&&<h3>{bn?"সহজে ব্যবহার":"Accessibility"}</h3>}
        <label className="field">
          <span>{bn?"পাতা বদলের অ্যানিমেশন":"Section transitions"}</span>
          <select value={value.motion} onChange={event => onChange({ motion: event.target.value as Preferences['motion'] })}>
            <option value="system">{bn?"ডিভাইসের সেটিং অনুযায়ী":"Follow device motion settings"}</option><option value="off">{bn?"বন্ধ":"Off"}</option>
          </select>
        </label>
      </section>
      <section className="panel">
        <h2>{bn?"প্রকল্পের অগ্রগতি":"Project tracking"}</h2>
        <label className="preference-check"><input type="checkbox" checked={value.questRewards!==false} onChange={event=>onChange({questRewards:event.target.checked})}/> {bn?"শেখার পয়েন্ট ও অর্জন দেখান":"Research XP and achievements in Guided Explorer"}</label>
        <label className="preference-check"><input type="checkbox" disabled={value.questRewards===false} checked={value.questCelebrations!==false} onChange={event=>onChange({questCelebrations:event.target.checked})}/> {bn?"নতুন মাইলফলক উদ্‌যাপন করুন":"Celebrate new milestones"}</label>
        {active&&<h3>{bn?"শেখার সহায়তা":"Learning help"}</h3>}
        <label className="preference-check"><input type="checkbox" checked={value.autoTours !== false} onChange={event => onChange({ autoTours: event.target.checked })} /> {bn?"শেখার সময় টিউটোরিয়াল প্রস্তাব করুন":"Offer tutorials in Guided Explorer"}</label>
        <label className="preference-check"><input type="checkbox" checked={value.contextHelp !== false} onChange={event => onChange({ contextHelp: event.target.checked })} /> {bn?"কাজ অনুযায়ী পরামর্শ দেখান":"Show contextual guidance"}</label>
        <label className="preference-check"><input type="checkbox" checked={value.showNavigator !== false} onChange={event => onChange({ showNavigator: event.target.checked })} /> {bn?"গবেষণার পথনির্দেশ দেখান":"Show Research Navigator in Guided Explorer"}</label>
        <label className="preference-check"><input type="checkbox" checked={value.openTasksOnly} onChange={event => onChange({ openTasksOnly: event.target.checked })} /> {bn?"কাজের তালিকা থেকে শেষ করা কাজ আড়াল করুন":"Hide completed tasks on the roadmap"}</label>
        <button className="button secondary" type="button" onClick={onReplayTutorials}><RotateCcw size={16} aria-hidden="true"/>{bn?"সব টিউটোরিয়াল আবার দেখুন":"Replay All Tutorials"}</button>
        <p>{bn?"কাজের তালিকায় সব কাজ বা শুধু অসমাপ্ত কাজ দেখতে পারবেন।":"Open the roadmap to switch between all tasks and unfinished work at any time."}</p>
        <button className="button secondary" onClick={() => onChange({ ...defaultPreferences, compactResults: undefined })}><RotateCcw size={16} />{bn?"প্রদর্শনের আগের সেটিং ফিরিয়ে আনুন":"Restore display defaults"}</button>
      {active&&<p><a href="#privacy">{bn?'অফলাইন তথ্য ও ব্যাকআপ':'Offline data and backups'}</a></p>}
      </section>
    </div>
  </>;
}
