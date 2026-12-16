import { useState } from 'react';
import type { WritingStudio, WritingTarget } from '@/lib/writing-studio';
import { ChoiceCards } from '@/components/shared/ChoiceCards';

const tools = [['Comment', 'Add comment'], ['Equation', 'Insert equation'], ['Figure caption', 'Add figure caption'], ['Table caption', 'Add table caption']] as const;
type Kind = typeof tools[number][0];

export function SectionTools({ section, studio, save, insert }: {
  section: WritingTarget; studio: WritingStudio; save: (studio: WritingStudio) => void; insert: (text:string) => void;
}) {
  const [kind, choose] = useState<Kind>();
  const [drafts, edit] = useState<Partial<Record<Kind, string>>>({});
  const comments = studio.comments ?? [];
  const active = comments.filter(c => c.section === section);
  const comment = kind === 'Comment';
  const value = kind ? drafts[kind] ?? '' : '';
  const unresolved = active.filter(item => !item.resolved).length;
  return <details className="atlas-tools"><summary>Insert or comment{unresolved > 0 && ' · ' + unresolved + ' unresolved'}</summary>
    <ChoiceCards label="What would you like to add?" options={tools.map(([value,label]) => ({value,label}))} selected={kind ? [kind] : []} onChoose={choose} />
    {kind && <><label className="field">{kind}<input value={value} maxLength={2000} onChange={e => edit({ ...drafts, [kind]:e.target.value })}
      placeholder={kind === 'Equation' ? 'e.g. y = β₀ + β₁x + ε' : undefined} /></label>
    <p>{comment ? 'Comments stay in the project and saved versions.' : 'Inserts editable text at the cursor. Include the number in your caption.'}</p>
    <button className="button secondary" disabled={!value.trim() || comment && comments.length >= 200} onClick={() => {
      if (comment) {
        save({...studio, comments:[...comments,{id:crypto.randomUUID(),section,text:value,resolved:false}]});
        edit({ ...drafts, Comment: '' });
      } else insert((kind === 'Equation' ? 'Equation ' : kind.split(' ')[0] + ' ') + value.trim());
    }}>{comment ? 'Add section comment' : 'Insert into manuscript'}</button></>}
    {active.map(c => <article key={c.id}><p>{c.text}</p><label><input type="checkbox" checked={c.resolved}
      onChange={() => save({...studio, comments:comments.map(i => i === c ? {...i,resolved:!i.resolved} : i)})} />Resolved</label>
      <button className="text-button" onClick={() => save({...studio, comments:comments.filter(i => i !== c)})}>Remove comment</button></article>)}
  </details>;
}
