import {useStudyLabels,useStudyText} from '@/components/guided/studyLabels';
import { useRef, useState } from 'react';
import { z } from 'zod';
import { useDeviceSetting } from '../shared/useDeviceSetting';

const highlights = z.array(z.object({
  start: z.int().nonnegative(), end: z.int().positive(), quote: z.string().max(3000), note: z.string().max(1500),
})).max(100);

export function ReaderHighlights({ text, storageKey, split }: { text: string; storageKey: string; split: boolean }) {
  const studyLabel=useStudyLabels();
  const localize=useStudyText();
  const ref = useRef<HTMLParagraphElement>(null);
  const [items, save, error] = useDeviceSetting(storageKey, highlights, []);
  const [message, report] = useState('');
  const [selected, select] = useState<number>();
  const [note, edit] = useState('');
  function mark() {
    const selection = window.getSelection();
    const root = ref.current;
    if (!root || !selection?.rangeCount || selection.isCollapsed || !root.contains(selection.anchorNode) || !root.contains(selection.focusNode)) {
      report('Select a passage in Page text first.'); return;
    }
    const range = selection.getRangeAt(0);
    const prefix = document.createRange();
    prefix.selectNodeContents(root);
    prefix.setEnd(range.startContainer, range.startOffset);
    const start = prefix.toString().length, quote = range.toString(), end = start + quote.length;
    if (!quote.trim() || quote.length > 3000 || text.slice(start,end) !== quote || items.some(i => start < i.end && end > i.start)) {
      report('Select up to 3,000 characters without overlapping existing highlights.'); return;
    }
    if (save([...items, {start,end,quote,note:''}].sort((a,b) => a.start-b.start))) {
      select(start); edit(''); report('Highlight saved on this device.');
    }
  }
  let cursor = 0;
  const parts = items.map(item => {
    if (text.slice(item.start,item.end) !== item.quote || cursor > item.start) return null;
    const before = text.slice(cursor,item.start);
    cursor = item.end;
    return <span key={item.start}>{before}<mark>{item.quote}</mark></span>;
  });
  return <details className="atlas-tools" open={split || undefined}><summary>{studyLabel("Page text")}</summary>
    <p className="atlas-reader-text" ref={ref}>{parts}{text.slice(cursor)}</p>
    <button className="button secondary" onMouseDown={e => e.preventDefault()} onClick={mark} disabled={items.length >= 100}>{studyLabel("Highlight selection")}</button>
    <p role="status">{localize(error || message)}</p>
    {items.map(item => <article key={item.start}><q>{item.quote}</q>
      {item.start === selected ? <>
        <label className="field">{studyLabel("Annotation")}<textarea value={note} maxLength={1500} onChange={e => edit(e.target.value)} /></label>
        <button className="button" onClick={() => { if (save(items.map(i => i === item ? {...i,note} : i))) select(undefined); }}>{studyLabel("Save annotation")}</button>
      </> : <><p>{item.note}</p><button className="text-button" onClick={() => {select(item.start); edit(item.note);}}>{studyLabel("Annotate")}</button></>}
      <button className="text-button" onClick={() => { if (save(items.filter(i => i !== item))) report('Highlight removed.'); }}>{studyLabel("Remove highlight")}</button>
    </article>)}
  </details>;
}
