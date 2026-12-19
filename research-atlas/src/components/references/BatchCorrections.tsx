import {useStudyLabels} from '@/components/guided/studyLabels';
import { useState } from 'react';
import { correctLibraryMetadata, referenceMetadataFields, type LibraryEntry } from '@/lib/atlas-library';
import type { Props } from './atlas-library-props';

export function BatchCorrections({ shown, projects, onChangeProjects, notify }: Pick<Props,'projects'|'onChangeProjects'|'notify'> & {shown: LibraryEntry[]}) {
  const studyLabel=useStudyLabels();
  const [keys, select] = useState<string[]>([]);
  const [journal, edit] = useState('');
  const [year, date] = useState('');
  const entries = shown.filter(e => e.links.length);
  const links = entries.filter(e => keys.includes(e.key)).flatMap(e => e.links);
  function apply() {
    try {
      const next = links.reduce((current, link) => {
        const fields = referenceMetadataFields(link.paper);
        return correctLibraryMetadata(current, link, {...fields, journal: journal.trim() || fields.journal, year: year || fields.year}, false);
      }, projects);
      onChangeProjects(next); notify('Corrected ' + links.length + ' project references.');
      select([]); edit(''); date('');
    } catch (error) { notify(error instanceof Error ? error.message : 'No changes applied.'); }
  }
  return <details className="atlas-tools"><summary>{studyLabel("Batch metadata correction")}</summary>
    <p>Choose references on this page. Changes affect all linked project copies. Blank fields and existing manuscript citations stay unchanged. Changing journals clears journal metrics.</p>
    {entries.map(e => <label key={e.key}><input type="checkbox" checked={keys.includes(e.key)} onChange={ev => select(ev.target.checked ? [...keys,e.key] : keys.filter(k => k !== e.key))} />{e.paper.title} · {e.paper.journal} · {e.paper.year}</label>)}
    <label className="field">{studyLabel("Corrected journal")}<input maxLength={500} value={journal} onChange={e => edit(e.target.value)} /></label>
    <label className="field">{studyLabel("Corrected year")}<input maxLength={4} inputMode="numeric" value={year} onChange={e => date(e.target.value)} /></label>
    <button className="button" disabled={!links.length || (!journal.trim() && !year) || (!!year && !/^\d{4}$/.test(year))} onClick={apply}>Apply to {links.length} project copies</button>
  </details>;
}
