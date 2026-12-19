import {useStudyLabels} from '@/components/guided/studyLabels';
import { useEffect, useState } from 'react';
import { z } from 'zod';
import { shiftDate, type Conference } from '@/lib/conferences';
import { budgetCurrencies } from '@/lib/research-plan';
import { useDeviceSetting } from '../shared/useDeviceSetting';

const checks = ['Abstract ready', 'Files anonymized', 'Authors approved', 'Submission confirmed'];
const schema = z.record(z.string(), z.object({ currency: z.enum(budgetCurrencies), fee: z.string().regex(/^\d{0,9}(\.\d{0,2})?$/), done: z.array(z.string()) }));
export function ConferencePrep({ events, today }: {events: Conference[]; today: string}) {
  const studyLabel=useStudyLabels();
  const [items, save, error] = useDeviceSetting('atlas-conference-prep', schema, {});
  const [notify, toggle] = useState(false);
  const [notice, report] = useState('');
  const deadlines = events.filter(e => e.status !== 'cancelled').flatMap(e => e.deadlines.filter(d => d.date >= today && d.date <= shiftDate(today,7))
    .map(d => d.date + ' · ' + e.title + ' · ' + d.label)).sort().join('\n');
  useEffect(() => {
    if (!notify || !deadlines) return;
    try { new Notification('Conference deadlines within seven days', { body: deadlines, tag: 'atlas-conference' }); }
    catch { report('Desktop alerts unavailable. See deadlines here.'); }
  }, [notify, deadlines]);
  const fee = (id: string) => items[id] ?? { currency:'BDT',fee:'',done:[] };
  return <section className="atlas-tools">
    {deadlines && <p role="status" style={{whiteSpace:'pre-line'}}>{studyLabel("Due within seven days")}<br/>{deadlines}</p>}
    <details><summary>{studyLabel("Compare registration fees & prepare submissions")}</summary>
      <p>Enter organizer quotes on this device. Sorted by currency and amount, with no exchange conversion. Alerts run while this conference screen is open.</p>
      <button className="button secondary" aria-pressed={notify} onClick={async () => {
        if (notify) {toggle(false); return;}
        try {
          if (await Notification.requestPermission() === 'granted') { toggle(true); report(''); }
          else report('Notifications blocked. Deadlines still appear here.');
        } catch { report('Notifications unavailable in this browser.'); }
      }}>{notify ? 'Stop desktop alerts' : 'Enable desktop deadline alerts'}</button>
      <p role="status">{error || notice}</p>
      <div className="tool-grid">{events.slice().sort((a,b) => {
        const x=fee(a.id), y=fee(b.id);
        return x.currency.localeCompare(y.currency) || Number(x.fee || Infinity)-Number(y.fee || Infinity);
      }).map(event => {
        const item=fee(event.id);
        const patch=(data:Partial<typeof item>) => save({...items,[event.id]:{...item,...data}});
        return <section key={event.id}><strong>{event.title}</strong>
          <label className="field">{studyLabel("Currency")}<select value={item.currency} onChange={e => patch({currency:e.target.value as typeof item.currency})}>{budgetCurrencies.map(c => <option key={c}>{c}</option>)}</select></label>
          <label className="field">{studyLabel("Registration fee")}<input inputMode="decimal" value={item.fee} onChange={e => patch({fee:e.target.value})} /></label>
          {checks.map(c => <label key={c}><input type="checkbox" checked={item.done.includes(c)} onChange={e => patch({done:e.target.checked ? [...item.done,c] : item.done.filter(v => v !== c)})} />{c}</label>)}
        </section>;
      })}</div>
    </details>
  </section>;
}
