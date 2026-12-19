import { useGuided } from '../guided/context';
import type { JournalMetrics as MetricRecord } from '@/lib/model';
import { metricNumber } from '@/lib/ranking';
import { External } from '@/components/shared/External';
import { JournalFee, QuartileBadge } from '@/components/shared/publication/RankingControls';

export function JournalSourceMetrics({ value }: { value: MetricRecord }) {
  const {bn} = useGuided();
  return <>
    <p><strong>{value.title}</strong> · ISSN {value.issn}</p>
    <QuartileBadge value={value.journalQuartile} />
    <dl className="paper-costs"><JournalFee fee={value.journalFee} /></dl>
    <div className="chips">
      <span className="tag">{bn?"লেখাপ্রতি সাম্প্রতিক উদ্ধৃতি":"Recent citations per paper"} {value.citedness == null ? (bn?"নেই":"unavailable") : metricNumber(value.citedness)}</span>
      <span className="tag">{bn?"জার্নালের h-index":"Journal h-index"} {value.hIndex == null ? (bn?"নেই":"unavailable") : metricNumber(value.hIndex)}</span>
    </div>
    <p className="muted">{bn?"OpenAlex · যাচাই":"OpenAlex · checked"} <time dateTime={value.checkedAt}>{new Date(value.checkedAt).toLocaleDateString()}</time></p>
    <External href={value.sourceId}>{bn?"OpenAlex-এ দেখুন":"OpenAlex journal record"}</External>
  </>;
}
