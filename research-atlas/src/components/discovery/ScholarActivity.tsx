import {useStudyLabels} from '@/components/guided/studyLabels';
import type { Scholar } from '@/lib/scholars';

export function ScholarActivity({ activity }: { activity: NonNullable<Scholar['activity']> }) {
  const studyLabel=useStudyLabels();
  return <div className="scholar-activity">
    {(['publications', 'citations'] as const).map(metric => {
      const data = activity.filter(row => row[metric] != null).sort((a, b) => a.year - b.year);
      if (!data.length) return null;
      const max = Math.max(1, ...data.map(row => row[metric]!));
      const title = metric === 'publications' ? 'Publications by year' : 'Citations received by year';
      const step = 640 / data.length;
      const labelStep = Math.max(1, Math.ceil(data.length / 6));
      return <section className="panel scholar-chart" key={metric}><h3>{title}</h3><small>OpenAlex author activity · all work types</small>
        <svg viewBox="0 0 640 130" className="scholar-activity-graph" role="img" aria-label={title + ', OpenAlex author activity'}>
          {data.map((row, index) => {
            const height = 104 * row[metric]! / max;
            return <g key={row.year}><rect x={index * step + step * .18} y={108 - height} width={step * .64} height={height}><title>{row.year}: {row[metric]}</title></rect>
              {index % labelStep === 0 && <text x={Math.max(25, Math.min(615, (index + .5) * step))} y={127} textAnchor="middle">{row.year}</text>}</g>;
          })}
        </svg>
        <details><summary>{studyLabel("View yearly values")}</summary><dl className="scholar-year-counts">
          {data.map(row => <div key={row.year}><dt>{row.year}</dt><dd>{row[metric]!.toLocaleString()}</dd></div>)}
        </dl></details>
      </section>;
    })}
  </div>;
}
