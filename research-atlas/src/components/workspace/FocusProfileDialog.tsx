import { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { accents, emptyFocus, goals, type FocusProfile } from '@/lib/focus-studio';
import { disciplines } from '@/lib/content';
import { manuscriptStyles } from '@/lib/writing-studio';

function choices<T extends string>(items: readonly T[], selected: T[], change: (next: T[]) => void, label: (item: T) => string = item => item) {
  return <div className="fs-chips">{items.map(item => {
    const active = selected.includes(item);
    return <button key={item} type="button" aria-pressed={active}
      onClick={() => change(active ? selected.filter(value => value !== item) : [...selected,item])}>
      {active && <Check size={15} aria-hidden="true"/>}{label(item)}</button>;
  })}</div>;
}

export function FocusProfileDialog({profile, save, close}: {
  profile: FocusProfile; save: (value: FocusProfile) => void; close: () => void;
}) {
  const [draft,setDraft] = useState(profile);
  const [text,setText] = useState('');
  const [error,setError] = useState('');
  const patch = (values: Partial<FocusProfile>) => setDraft(previous => ({...previous,...values}));
  const topics = disciplines.filter(item => draft.disciplines.includes(item.name)).flatMap(item => item.domains.slice(0,3));
  function interests(values: string[]) {
    if (values.length > 12) { setError('Choose up to 12 interests.'); return false; }
    patch({interests:values});
    setError('');
    return true;
  }
  function add() {
    const value = text.trim();
    const next = value && !draft.interests.some(t => t.toLowerCase() === value.toLowerCase()) ? [...draft.interests,value] : draft.interests;
    if (interests(next)) { setText(''); return next; }
  }
  return <AtlasDialog title="Personalize Focus Studio" sheet onClose={close}
    description="Optional · Saved in this browser only. Guest and account preferences are separate.">
    <form className="fs-form" onSubmit={e => { e.preventDefault(); const next = add(); if (next) save({...draft, interests:next, setup:'saved'}); }}>
      <fieldset><legend>Academic disciplines</legend>
        {choices(disciplines.map(item => item.name),draft.disciplines,values => patch({disciplines:values}))}
      </fieldset>
      <fieldset><legend>Research interests</legend>
        <div className="fs-add"><input aria-label="Custom research interest" placeholder="Add a topic" maxLength={65}
          value={text} onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); add(); } }}/>
          <button type="button" className="button secondary" onClick={add} disabled={!text.trim()}><Plus size={17}/>Add</button>
        </div>
        <div className="fs-chips">{draft.interests.map((term,i) => <button key={term} type="button"
          aria-pressed="true" aria-label={'Remove '+term} onClick={() => interests(draft.interests.filter(t => t !== term))}>
          {i===0 && <small>Primary · </small>}{term} <X size={14} aria-hidden="true"/></button>)}
          {topics.filter(t => !draft.interests.includes(t)).map(t => <button type="button" key={t} onClick={() => interests([...draft.interests,t])}>{t}</button>)}
        </div>
        {error && <p role="alert">{error}</p>}
      </fieldset>
      <fieldset><legend>Current goals</legend>
        {choices(Object.keys(goals) as FocusProfile['goals'],draft.goals,values => patch({goals:values}),key => goals[key])}
      </fieldset>
      <label className="preference-check"><input type="checkbox" checked={draft.recommendations} onChange={e=>patch({recommendations:e.target.checked})}/>Personalized conference suggestions</label>
      <details><summary>Conference, writing and display preferences</summary>
        <div className="fs-settings">
          <label>Conference region<select value={draft.region} onChange={e=>patch({region:e.target.value as FocusProfile['region']})}>
            <option value="any">Anywhere</option><option value="bangladesh">Bangladesh</option><option value="international">International</option></select></label>
          <label>Event format<select value={draft.format} onChange={e=>patch({format:e.target.value as FocusProfile['format']})}>
            <option value="any">Any format</option><option value="physical">In person</option><option value="hybrid">Hybrid</option><option value="online">Online</option></select></label>
          <label>Discipline accent<select value={draft.accent} onChange={e=>patch({accent:e.target.value as FocusProfile['accent']})}>
            {accents.map(name=><option key={name}>{name}</option>)}</select></label>
          <label>Default Word citations<select value={draft.citation} onChange={e=>patch({citation:e.target.value as FocusProfile['citation']})}>
            {manuscriptStyles.map(style=><option key={style} value={style}>{style.toUpperCase()}</option>)}</select></label>
          <label>Institution (optional)<input value={draft.institution} maxLength={150} onChange={e=>patch({institution:e.target.value})}/></label>
          <label className="preference-check"><input type="checkbox" checked={draft.openAccess} onChange={e=>patch({openAccess:e.target.checked})}/>Default to open access in Discover</label>
        </div>
        <button className="text-button" type="button" onClick={()=>{setDraft(emptyFocus);setText('');setError('');}}>Reset profile choices</button>
      </details>
      <div className="fs-save"><button className="button" type="submit">Save preferences</button><button className="button secondary" type="button" onClick={close}>{profile.setup === 'saved' ? 'Cancel' : 'Skip for now'}</button></div>
    </form>
  </AtlasDialog>;
}
