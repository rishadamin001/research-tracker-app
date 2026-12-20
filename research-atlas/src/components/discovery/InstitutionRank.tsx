import { useGuided } from '../guided/context';
import { z } from 'zod';
import type { Institution } from '@/lib/scholars';

const official = 'https://www.topuniversities.com/';
const profiles: Record<string,string> = {
  I205746353: 'university-dhaka', I183697816: 'bangladesh-university-engineering-technology', I165779595: 'university-melbourne',
};
const ranking = z.object({
  id:z.string().regex(/^I[0-9]+$/), series:z.literal('QS World University Rankings'),
  edition:z.number().int().min(2000).max(2100), band:z.string().regex(/^=?[1-9]\d*(?:[–-][1-9]\d*|\+)?$/),
  verified:z.iso.date(), source:z.url().startsWith(official), redistributionAuthorized:z.literal(true),
});
export function importRankings(data:unknown) {
  return ranking.array().parse(data).sort((a,b)=>b.edition-a.edition);
}
const authorized = importRankings([]);
export function InstitutionRank({item}:{item:Institution}) {
  const {bn}=useGuided();
  const id = item.openAlex, profile = id && profiles[id];
  const rank = id && authorized.find(record=>record.id===id);
  return <small>{rank && <>{rank.series} {rank.edition} · {rank.band} · checked {rank.verified} · </>}
    <a target="_blank" rel="noreferrer" href={rank ? rank.source : official + (profile ? 'universities/'+profile : 'world-university-rankings')}>{bn?'QS র‍্যাঙ্কিং দেখুন':'View QS ranking'} ↗</a></small>;
}

export function BatchSize({value,change,label}:{value:number; change:(size:number)=>void; label:string}) {
  const {bn}=useGuided();
  return <label>{bn?'প্রতি পাতায় '+(label==='Researchers'?'গবেষক':'প্রকাশনা'):label+' per page'}<select value={value} onChange={e=>change(Number(e.target.value))}>{[20,50,100].map(n=><option key={n}>{n}</option>)}</select></label>;
}
