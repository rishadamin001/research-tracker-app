import {useStudyLabels} from '@/components/guided/studyLabels';
import { useState } from 'react';
import { collectionNames, readCollections, storeCollections, type SavedCollection } from '@/lib/library-collections';

type Filters = Omit<SavedCollection, 'name'>;
export function LibraryCollections({ filters, onChange }: { filters: Filters; onChange: (filters: Filters) => void }) {
  const studyLabel=useStudyLabels();
  const [collections, setCollections] = useState(readCollections);
  const [name, setName] = useState('');
  const [notice, setNotice] = useState('');
  function persist(next: SavedCollection[], message: string) {
    if (!storeCollections(next)) { setNotice('This browser could not save the collection.'); return; }
    setCollections(next); setNotice(message);
  }
  return <section className="library-collections" aria-label={studyLabel("Literature collections")}>
    <h3>{studyLabel("Literature collections")}</h3>
    <div className="two-col"><label className="field"><span>{studyLabel("Smart collection")}</span><select value={filters.kind} onChange={event => onChange({ ...filters, kind: event.target.value as Filters['kind'] })}>
      <option value="">{studyLabel("All references")}</option>{Object.entries(collectionNames).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label className="field"><span>{studyLabel("Published from")}</span><input inputMode="numeric" value={filters.year} maxLength={4}
        onChange={event => onChange({ ...filters, year: event.target.value.replace(/\D/g, '').slice(0, 4) })} /></label></div>
    {filters.kind === 'recent' && <p className="muted">Shows the last ten saved entries by reference order in each project.</p>}
    <details><summary>{studyLabel("Save or open a collection")}</summary>
      <form className="button-row" onSubmit={event => {
        event.preventDefault();
        const label = name.trim();
        if (!label || collections.length >= 20 || (filters.year && filters.year.length !== 4)) return;
        if (collections.some(item => item.name.toLocaleLowerCase() === label.toLocaleLowerCase())) {
          setNotice('A collection already uses that name.'); return;
        }
        persist([...collections, { ...filters, name: label }], 'Collection saved on this device.');
        setName('');
      }}><label className="field"><span>{studyLabel("Collection name")}</span><input maxLength={48} value={name} onChange={event => setName(event.target.value)} /></label>
        <button type="submit" className="button secondary small" disabled={!name.trim() || collections.length >= 20 || Boolean(filters.year && filters.year.length !== 4)}>{studyLabel("Save current filters")}</button></form>
      <ul>{collections.map(item => <li key={item.name}>
        <button type="button" className="text-button" onClick={() => onChange(item)}>{item.name}</button>
        <button type="button" className="text-button" aria-label={'Remove collection ' + item.name} onClick={() => persist(collections.filter(saved => saved !== item), 'Filter collection removed.')}>{studyLabel("Remove")}</button>
      </li>)}</ul>
      <p className="muted">Saved collections store filter criteria. Their results update with your Library.</p>
      {notice && <p role="status">{notice}</p>}
    </details>
  </section>;
}
