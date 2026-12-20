import {useGuided} from '../guided/context';
import {useStudyLabels} from '@/components/guided/studyLabels';
import { Search, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { scholarSuggestions, type ScholarSuggestion, type ScholarMode } from '@/lib/scholars';
import { useScholarTask } from './useScholarTask';

function Match({ text, query }: { text: string; query: string }) {
  const at = text.toLowerCase().indexOf(query.toLowerCase());
  return at < 0 ? text : <>{text.slice(0, at)}<mark>{text.slice(at, at + query.length)}</mark>{text.slice(at + query.length)}</>;
}

export function ScholarSearchBox({ autoFocus, mode, label, placeholder, query, change, submit, choose }: {
  autoFocus?:boolean; mode: ScholarMode; label: string; placeholder: string; query: string; change: (value: string) => void;
  submit: (event: FormEvent) => void; choose: (item: ScholarSuggestion) => void;
}) {
  const studyLabel=useStudyLabels();
  const {bn,active:guided}=useGuided();
  const box = useRef<HTMLInputElement>(null);
  const list = useId(), input = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const task = useScholarTask<ScholarSuggestion[]>();
  const { run, reset } = task;
  const term = query.trim();
  useEffect(() => {
    reset();
    if (!open || term.length < 3) return;
    const timer = setTimeout(() => void run(signal => scholarSuggestions(mode, term, signal)), 360);
    return () => clearTimeout(timer);
  }, [mode, open, term, reset, run]);
  const choices = task.data ?? [];
  const shown = open && choices.length > 0;
  function pick(item: ScholarSuggestion) { setOpen(false); setActive(-1); reset(); choose(item); }
  return <form onSubmit={event => { setOpen(false); setActive(-1); reset(); submit(event); }} className="scholar-search-line">
    <div className="scholar-combobox" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) { setOpen(false); setActive(-1); }
    }}>
      <label htmlFor={input}>{label}</label>
      <div className="scholar-input">
        <Search size={17} aria-hidden="true" />
        <input autoFocus={autoFocus} id={input} ref={box} role="combobox" type="search" autoComplete="off" aria-autocomplete="list" aria-expanded={shown}
          aria-controls={shown ? list : undefined} aria-activedescendant={shown && choices[active] ? list + '-' + active : undefined}
          placeholder={placeholder} value={query} required minLength={2} maxLength={150}
          onFocus={() => { if (!guided) setOpen(true); }} onChange={event => { setActive(-1); setOpen(true); change(event.target.value); }}
          onKeyDown={event => {
            if (event.key === 'Escape' && open) { event.preventDefault(); setOpen(false); setActive(-1); }
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault(); setOpen(true);
              if (choices.length) setActive(index => event.key === 'ArrowDown' ? (index + 1) % choices.length : index <= 0 ? choices.length - 1 : index - 1);
            }
            if (event.key === 'Enter' && shown && choices[active]) { event.preventDefault(); pick(choices[active]); }
          }} />
        {query && <button className="icon-button" type="button" aria-label={bn?'খোঁজার শব্দ মুছুন':'Clear scholar search'} onClick={() => { change(''); setActive(-1); box.current?.focus(); }}><X size={17} aria-hidden="true" /></button>}
      </div>
      {shown && <ul id={list} role="listbox" aria-label={label + (bn?' · পরামর্শ':' suggestions')} className="scholar-suggestions">
        {choices.map((item, index) => <li key={item.id} id={list + '-' + index} role="option" aria-selected={index === active}
          onPointerDown={event => event.preventDefault()} onClick={() => pick(item)}>
          <strong><Match text={item.name} query={term} /></strong>{item.hint && <small>{item.hint}</small>}
        </li>)}
      </ul>}
      {open && term.length >= 3 && <span role="status" className={shown ? 'scholar-sr' : 'scholar-search-status'}>
        {bn ? (task.pending?'পরামর্শ খোঁজা হচ্ছে…':task.error?'এখন পরামর্শ পাওয়া যাচ্ছে না। খুঁজে দেখতে পারেন।':task.data?choices.length?choices.length+'টি পরামর্শ':'পরামর্শ নেই। খুঁজে দেখতে পারেন।':'') : task.pending ? 'Finding suggestions…' : task.error || (task.data ? choices.length ? choices.length + ' suggestions' : 'No suggestions. Try a full search.' : '')}
      </span>}
    </div>
    <button type="submit" className="button">{studyLabel("Search")}</button>
  </form>;
}
