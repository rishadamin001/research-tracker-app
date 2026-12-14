import { useState } from 'react';
import type { WritingStudio, WritingTarget } from '@/lib/writing-studio';

export function SectionTools({ section, studio, save, insert }: {
  section: WritingTarget; studio: WritingStudio; save: (studio: WritingStudio) => void; insert: (text:string) => void;
}) {
  const [kind, choose] = useState('Comment');
  const [value, edit] = useState('');
  const comments = studio.comments ?? [];
  const active = comments.filter(c => c.section === section);
  const comment = kind === 'Comment';
  return <details className="atlas-tools"><summary>Equations, captions & comments ({active.filter(c => !c.resolved).length})</summary>
    <label className="field">Section tool<select value={kind} onChange={e => choose(e.target.value)}>
      {['Comment','Equation','Figure caption','Table caption'].map(k => <option key={k}>{k}</option>)}</select></label>
    <label className="field">{kind}<input value={value} maxLength={2000} onChange={e => edit(e.target.value)}
      placeholder={kind === 'Equation' ? 'e.g. y = β₀ + β₁x + ε' : undefined} /></label>
    <p>{comment ? 'Comments stay in the project and saved versions.' : 'Inserts editable text at the cursor. Include the number in your caption.'}</p>
    <button className="button secondary" disabled={!value.trim() || comment && comments.length >= 200} onClick={() => {
      if (comment) {
        save({...studio, comments:[...comments,{id:crypto.randomUUID(),section,text:value,resolved:false}]});
        edit('');
      } else insert((kind === 'Equation' ? 'Equation ' : kind.split(' ')[0] + ' ') + value.trim());
    }}>{comment ? 'Add section comment' : 'Insert ' + kind.toLowerCase()}</button>
    {active.map(c => <article key={c.id}><p>{c.text}</p><label><input type="checkbox" checked={c.resolved}
      onChange={() => save({...studio, comments:comments.map(i => i === c ? {...i,resolved:!i.resolved} : i)})} />Resolved</label>
      <button className="text-button" onClick={() => save({...studio, comments:comments.filter(i => i !== c)})}>Remove comment</button></article>)}
  </details>;
}
