import { UserRound } from 'lucide-react';
import { useState } from 'react';
import type { Scholar } from '@/lib/scholars';

const bengio = {
  id: 'A5086198262',
  orcid: 'https://orcid.org/0000-0002-9322-3515',
  wikidata: 'https://www.wikidata.org/wiki/Q3572699',
  asset: 'data/scholar-bengio.jpg',
  source: 'https://commons.wikimedia.org/wiki/File:ICLR_2025_-_Yoshua_Bengio_01.jpg',
  attribution: 'Xuthoria',
  license: 'https://creativecommons.org/licenses/by-sa/4.0/',
  licenseName: 'CC BY-SA 4.0',
  verifiedAt: '2026-12-17',
  position: {
    role: 'Professor', department: 'Computer Science and Operations Research', institution: 'Université de Montréal',
    source: 'https://diro.umontreal.ca/repertoire-departement/professeurs/professeur/in/in13599/',
  },
  scopus: 'https://www.scopus.com/authid/detail.uri?authorId=7003958245',
};

export function verifiedScholarIdentity(scholar: Pick<Scholar, 'id' | 'orcid'>) {
  return scholar.id === bengio.id && scholar.orcid === bengio.orcid ? bengio : undefined;
}

export function ScholarPortrait({ scholar }: { scholar: Pick<Scholar, 'id' | 'orcid'> }) {
  const [failed, setFailed] = useState(false);
  const identity = verifiedScholarIdentity(scholar);
  if (!identity || failed) return <span className="scholar-initials" aria-hidden="true"><UserRound size={24} strokeWidth={1.55} /></span>;
  return <a className="scholar-portrait" href={identity.source} target="_blank" rel="noreferrer"
    aria-label={'Portrait credit: ' + identity.attribution + ', ' + identity.licenseName}
    title={identity.attribution + ' · ' + identity.licenseName + ' · displayed with a crop'}>
    <img src={(import.meta.env.BASE_URL || '/') + identity.asset} alt="" width={64} height={64} loading="lazy" decoding="async" onError={() => setFailed(true)} />
  </a>;
}
