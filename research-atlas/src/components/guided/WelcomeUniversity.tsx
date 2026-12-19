import { useEffect, useId, useState } from 'react';
import { ArrowRight, CheckCircle2, GraduationCap, PencilLine, Search } from 'lucide-react';
import { useGuided } from './context';

type Match = { id: string; name: string; location: string };
const examples: Match[] = [
  { id: 'https://ror.org/05wv2vq37', name: 'University of Dhaka', location: 'Dhaka, Bangladesh' },
  { id: 'https://ror.org/05a1qpv97', name: 'Bangladesh University of Engineering and Technology', location: 'Dhaka, Bangladesh' },
];

export function WelcomeUniversity({ next }: { next: () => void }) {
  const { bn, prefs, change } = useGuided();
  const id = useId();
  const [custom, setCustom] = useState(Boolean(prefs.university && !prefs.institutionId));
  const [query, setQuery] = useState('');
  const [options,setOptions] = useState<Match[]>(examples);
  const [status,setStatus] = useState<'initial'|'loading'|'ready'|'error'>('initial');
  const [active,setActive] = useState(-1);
  const [expanded,setExpanded] = useState(true);
  const term = query.trim();
  const remote = term.length >= 3 && !custom;
  useEffect(() => {
    if (!remote) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const { findInstitutions } = await import('@/lib/scholars');
        if (controller.signal.aborted) return;
        const found = await findInstitutions(term, controller.signal);
        if (controller.signal.aborted) return;
        const matches = new Map<string, Match>();
        for (const item of found) {
          const key = item.ror || item.openAlex;
          if (key && item.name.length <= 150) matches.set(key, { id: key, name:item.name, location:[item.city,item.country].filter(Boolean).join(', ') });
          if (matches.size >= 5) break;
        }
        setOptions([...matches.values()]);
        setStatus('ready');
      } catch {
        if (!controller.signal.aborted) setStatus('error');
      }
    }, 450);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [remote,term]);
  const results = remote ? status === 'ready' ? options : [] : examples.filter(item=>item.name.toLowerCase().includes(term.toLowerCase()));
  const reset = (value: string) => {
    if (value.trim() !== term) setStatus(value.trim().length >= 3 ? 'loading' : 'initial');
    setQuery(value);
    setActive(-1);
    setExpanded(true);
  };
  function select(item: Match) {
    change({ university: item.name, institutionId: item.id });
    reset('');
    setExpanded(false);
  }
  if (custom) return <div className="gw-fields">
    <label>{bn?'আপনার বিশ্ববিদ্যালয়ের নাম':'Your university name'}
      <input type="text" maxLength={150} value={prefs.university} onChange={event=>change({university:event.target.value,institutionId:''})} />
    </label>
    <p>{bn?'এই নাম শুধু এই ডিভাইসে থাকবে।':'This name stays on this device.'}</p>
    <button type="button" onClick={()=>setCustom(false)}><Search size={18}/>{bn?'তালিকায় খুঁজুন':'Search the directory'}</button>
  </div>;
  return <div className="gw-fields">
    {prefs.university && <div role="status" className="gw-saved"><CheckCircle2 size={19}/><bdi>{prefs.university}</bdi>
      <button type="button" onClick={()=>change({ university:'',institutionId:'' })}>{bn?'মুছুন':'Clear'}</button></div>}
    <label htmlFor={id}>{bn?'বিশ্ববিদ্যালয় খুঁজুন':'Search for a university'}</label>
    <input type="search" id={id} placeholder={bn?'যেমন University of Dhaka':'e.g. University of Dhaka'} value={query} maxLength={150} autoComplete="off"
      aria-describedby={id+'-info'} aria-autocomplete="list" role="combobox" aria-expanded={expanded && results.length>0}
      aria-controls={id+'-list'} aria-activedescendant={expanded && active>=0 ? id+'-'+active : undefined}
      onFocus={()=>setExpanded(true)} onChange={event=>reset(event.target.value)}
      onKeyDown={event=>{
        if (event.nativeEvent.isComposing) return;
        if (event.key==='Escape') { event.preventDefault(); setExpanded(false); setActive(-1); }
        if (!results.length) return;
        if (event.key==='ArrowDown'||event.key==='ArrowUp') {
          event.preventDefault();
          const index = event.key==='ArrowDown' ? (active+1)%results.length : active<=0 ? results.length-1 : active-1;
          setExpanded(true);
          setActive(index);
          document.getElementById(id+'-'+index)?.scrollIntoView({block:'nearest'});
        } else if (expanded && event.key==='Enter' && results[active]) { event.preventDefault(); select(results[active]); }
      }}/>
    <p id={id+'-info'}>{bn?'৩টি অক্ষর লিখলে ROR বা OpenAlex-এ নামটি খোঁজা হবে।':'After 3 characters, the search goes to ROR or OpenAlex.'}</p>
    <div className="gw-result-label" role="status">{remote
      ? status==='loading' ? bn?'খুঁজছি…':'Searching…'
        : status==='error' ? bn?'তালিকা আনা যায়নি। নিজেই নাম লিখতে পারেন।':'Directory unavailable. You can enter a name yourself.'
        : results.length===0 ? bn?'কোনো মিল নেই। নিজেই নাম লিখতে পারেন।':'No match. You can enter a name yourself.'
        : bn?'মিলে যাওয়া প্রতিষ্ঠান':'Matching institutions'
      : expanded && results.length>0 && (bn?'উদাহরণ':'Examples')}</div>
    <div id={id+'-list'} role="listbox" aria-label={bn?'বিশ্ববিদ্যালয়ের তালিকা':'University suggestions'} hidden={!expanded || !results.length}>
      {results.map((item,index)=><div key={item.id} id={id+'-'+index} role="option" aria-selected={active===index || (active<0 && prefs.institutionId===item.id)}
        onClick={()=>select(item)}>
        <GraduationCap size={21}/><span><bdi>{item.name}</bdi><small>{item.location}</small></span><ArrowRight size={16}/>
      </div>)}
    </div>
    <div className="gw-inline">
      <button type="button" onClick={()=>{if (query.trim() || prefs.institutionId) change({university:term,institutionId:''});reset('');setCustom(true);}}><PencilLine size={17}/>{bn?'আমার বিশ্ববিদ্যালয় তালিকায় নেই':'My university is not listed'}</button>
      <button type="button" onClick={()=>{change({university:'',institutionId:''});next();}}>{bn?'আমি বিশ্ববিদ্যালয়ে পড়ি না':"I'm not studying at a university"}</button>
    </div>
  </div>;
}
