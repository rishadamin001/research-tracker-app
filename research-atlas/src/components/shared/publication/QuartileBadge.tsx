import {useGuided} from '@/components/guided/context';
import { External } from '@/components/shared/External';
import type { Paper } from '@/lib/model';

export function QuartileBadge({ value, fallback = 'Quartile unavailable' }: { value: Paper['journalQuartile']; fallback?: string }) {
  const {bn}=useGuided();
  if (!value) return <span className="quartile-badge unavailable">{bn&&fallback==='Quartile unavailable'?'কোয়ার্টাইল পাওয়া যায়নি':fallback}</span>;
  return <div className="quartile-marker">
    <span className={`quartile-badge ${value.quartile.toLowerCase()}`} title={`Venue metric, not a paper-quality score. ${value.source} Citation Quartile for the journal in ${value.category}. SJR and JCR publish separate rankings.`}>{value.source} {value.quartile} · {value.year}</span>
    <div className="quartile-provenance"><small>{value.category}{value.provisional ? (bn?' · অস্থায়ী':' · Provisional') : ''}</small><External href={value.url}>{value.source} {(bn?'র‌্যাঙ্কিংয়ের উৎস':'ranking source')}</External></div>
  </div>;
}
