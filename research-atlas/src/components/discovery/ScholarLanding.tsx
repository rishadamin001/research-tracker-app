import {useGuided} from '../guided/context';
import {useStudyLabels} from '@/components/guided/studyLabels';
import { ArrowRight, Building2, Code2, BriefcaseBusiness, Cog, HeartPulse, Leaf, Users, MapPin } from 'lucide-react';
import { InstitutionRank } from './InstitutionRank';
import type { Institution } from '@/lib/scholars';

const institutions: (Institution & { tone: string })[] = [
  { name: 'University of Dhaka', ror: 'https://ror.org/05wv2vq37', openAlex: 'I205746353', city: 'Dhaka', country: 'Bangladesh', website: 'https://www.du.ac.bd/', tone: 'jade', source: 'ROR', types: ['education'], aliases: [], relationships: [] },
  { name: 'Bangladesh University of Engineering and Technology', ror: 'https://ror.org/05a1qpv97', openAlex: 'I183697816', city: 'Dhaka', country: 'Bangladesh', website: 'https://www.buet.ac.bd/', tone: 'sky', source: 'ROR', types: ['education'], aliases: [], relationships: [] },
  { name: 'The University of Melbourne', ror: 'https://ror.org/01ej9dk98', openAlex: 'I165779595', city: 'Melbourne', country: 'Australia', website: 'https://www.unimelb.edu.au/', tone: 'indigo', source: 'ROR', types: ['education'], aliases: [], relationships: [] },
];

export const scholarDisciplines = [
  { name: 'Computing', id: '17', icon: Code2 }, { name: 'Business', id: '14', icon: BriefcaseBusiness },
  { name: 'Engineering', id: '22', icon: Cog }, { name: 'Medicine', id: '27', icon: HeartPulse },
  { name: 'Environment', id: '23', icon: Leaf }, { name: 'Social sciences', id: '33', icon: Users },
];

const subjects: Record<string,string> = {17:'কম্পিউটার বিজ্ঞান',14:'ব্যবসা',22:'প্রকৌশল',27:'চিকিৎসাবিজ্ঞান',23:'পরিবেশ',33:'সমাজবিজ্ঞান'};

export function InstitutionArtwork({ tone = 'jade' }: { tone?: string }) {
  return <div className="scholar-building" data-tone={tone} aria-hidden="true"><Building2 size={40} strokeWidth={1.25} /></div>;
}

export function ScholarDisciplines({ selected, choose }: { selected?: string; choose: (field: { id: string; name: string }) => void }) {
  const studyLabel=useStudyLabels();
  const {bn}=useGuided();
  return <section className="scholar-browse"><h2>{studyLabel("Browse by discipline")}</h2><div className="scholar-disciplines">
    {scholarDisciplines.map(({ icon: Icon, ...field }) => <button key={field.id} type="button" className="button secondary"
      aria-pressed={selected === field.id} onClick={() => choose(field)}><Icon size={19} aria-hidden="true" />{bn?subjects[field.id]:field.name}</button>)}
  </div></section>;
}

export function ScholarLanding({ explore, bookmark }: { explore: (item: Institution) => void; bookmark: (item: Institution) => React.ReactNode }) {
  const studyLabel=useStudyLabels();
  const {bn}=useGuided();
  return <section className="scholar-browse"><h2>{studyLabel("Suggested institutions")}</h2><div className="scholar-featured">
    {institutions.map(({ tone, ...item }) => <article key={item.ror} className="panel scholar-feature">
      <InstitutionArtwork tone={tone} />
      <div><h3>{item.name}</h3><p className="scholar-place"><MapPin size={14} aria-hidden="true" />{item.city}, {item.country}</p><InstitutionRank item={item}/>
        <button type="button" className="text-button" aria-label={(bn?'প্রতিষ্ঠান দেখুন ':'Explore institution ') + item.name} onClick={() => explore(item)}>
          {bn?'প্রতিষ্ঠান দেখুন':'Explore institution'} <ArrowRight size={15} aria-hidden="true" />
        </button>{bookmark(item)}</div>
    </article>)}
  </div></section>;
}
