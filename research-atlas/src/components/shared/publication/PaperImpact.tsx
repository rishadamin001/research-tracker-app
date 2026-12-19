import {useGuided} from '@/components/guided/context';
import { metricNumber } from '@/lib/ranking';
import type { Paper } from '@/lib/model';
import { QuartileBadge } from './QuartileBadge';
import { PaperCosts } from './PaperCosts';

export function PaperImpact({ paper, compact = false }: { paper: Paper; compact?: boolean }) {
  const {bn}=useGuided();
  const details = <>
    <div className="chips">
      <span className="tag">Citation metadata: {['OpenAlex', 'Europe PMC', 'Crossref'].includes(paper.source) ? paper.source : 'source not recorded'}{paper.metricsRetrievedAt ? ` · retrieved ${new Date(paper.metricsRetrievedAt).toLocaleDateString()}` : ' · retrieval date not recorded'}</span>
      <span className="tag">Field-adjusted citations {paper.fwci == null ? 'unavailable' : `${metricNumber(paper.fwci)}×`}</span>
      {paper.inDoaj && <span className="tag">DOAJ</span>}
      {paper.workType && <span className="tag">{paper.workType.replaceAll('-', ' ')}</span>}
    </div>
    <PaperCosts paper={paper} />
  </>;
  return <div>
    <div className="paper-rank-row">
      <QuartileBadge value={paper.journalQuartile} fallback={paper.venueType && paper.venueType !== 'journal' ? (bn?'জার্নাল নয়':'Non-journal venue') : undefined} />
      <span className="paper-citations"><strong>{paper.citedByCount == null ? '—' : metricNumber(paper.citedByCount)}</strong>  {bn?'উদ্ধৃতি':'citations'}{paper.citedByCount == null ? (bn?' · সংখ্যা অজানা':' · count unavailable') : ''}</span>
    </div>
    {paper.isRetracted && <p className="error">{(bn?'উৎস অনুযায়ী লেখাটি প্রত্যাহার করা হয়েছে। প্রকাশকের বিজ্ঞপ্তি দেখুন।':'The recorded source flags this work as retracted. Check the publisher’s notice.')}</p>}
    {compact ? <details><summary>{(bn?'উদ্ধৃতি ও খরচের বিবরণ':'Citation and cost details')}</summary>{details}</details> : details}
  </div>;
}
