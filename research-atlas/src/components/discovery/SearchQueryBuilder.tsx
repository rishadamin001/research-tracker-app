import {useStudyLabels} from '@/components/guided/studyLabels';
import { useState } from 'react';

const fields = ['Required terms', 'Alternatives, comma separated', 'Exact phrase', 'Exclude terms'];

export function SearchQueryBuilder({ apply }: { apply: (query: string) => void }) {
  const studyLabel=useStudyLabels();
  const [terms, setTerms] = useState(['', '', '', '']);
  const [all, any, exact, exclude] = terms.map(term => term.trim().replace(/["()]/g, ''));
  const alternatives = any.split(',').map(term => term.trim()).filter(Boolean);
  const query = [all, alternatives.length && '(' + alternatives.join(' OR ') + ')', exact && '"' + exact + '"']
    .filter(Boolean).join(' AND ') + (exclude ? ' NOT (' + exclude + ')' : '');
  const valid = all.length >= 3 && !/\b(AND|OR|NOT)\b|[*]/.test(all) && query.length <= 300;
  return <form onSubmit={event => { event.preventDefault(); if (valid) apply(query); }}>
    <p className="muted">Atlas sends the required terms to the provider and checks the other terms against retrieved titles and abstracts.</p>
    <div className="two-col">{fields.map((label, index) =>
      <label className="field" key={label}>{label}<input maxLength={150} value={terms[index]}
        onChange={event => setTerms(terms.map((term, slot) => slot === index ? event.target.value : term))} /></label>)}</div>
    {query && <p>{query}</p>}
    <button type="submit" className="button secondary" disabled={!valid}>{studyLabel("Use query")}</button>
  </form>;
}
