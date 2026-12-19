import {useGuided} from '@/components/guided/context';
import { useState } from 'react';

const publisherMarks = new Map([
  ['elsevier', 'elsevier.svg'], ['elsevier bv', 'elsevier.svg'], ['elsevier ltd', 'elsevier.svg'],
  ['elsevier inc', 'elsevier.svg'], ['elsevier masson', 'elsevier.svg'],
  ['sage', 'sage.svg'], ['sage publications', 'sage.svg'], ['sage publications inc', 'sage.svg'],
  ['sage publications ltd', 'sage.svg'],
  ['springer nature', 'springer-nature.svg'], ['springer nature switzerland ag', 'springer-nature.svg'],
  ['springer nature singapore', 'springer-nature.svg'],
  ['wiley', 'wiley.svg'], ['wiley-blackwell', 'wiley.svg'], ['wiley periodicals llc', 'wiley.svg'],
  ['john wiley & sons', 'wiley.svg'], ['john wiley & sons inc', 'wiley.svg'], ['john wiley & sons ltd', 'wiley.svg'],
]);
const publisherInitials = new Map([
  ['ieee xplore', 'IEEE'], ['institute of electrical and electronics engineers', 'IEEE'],
  ['association for computing machinery', 'ACM'], ['proceedings of machine learning research', 'PMLR'],
  ['oxford university press', 'OUP'], ['cambridge university press', 'CUP'], ['iop publishing', 'IOP'],
  ['taylor & francis', 'T&F'],
]);

export function PublicationIdentity({ title, publisher, type, relationship }: { title: string; publisher?: string; type?: string; relationship?: string }) {
  const {bn}=useGuided();
  const [failedAsset, setFailedAsset] = useState<string>();
  const name = publisher?.normalize('NFKC').toLowerCase().replace(/[.,]/g, '').trim().replace(/\s+/g, ' ') ?? '';
  const asset = publisherMarks.get(name);
  const initials = publisherInitials.get(name) ?? (publisher && /^[A-Z\d]{2,7}$/.test(publisher) ? publisher :
    (publisher || title).trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase());
  const venueLabel = type === 'journal' ? (bn?'জার্নাল':'Journal') : type === 'conference' ? (bn?'সম্মেলন':'Conference') : type === 'repository' ? (bn?'সংগ্রহশালা':'Repository') : (bn?'প্রকাশনার স্থান':'Publication venue');
  return <div className="publication-identity">
    <span className="publication-mark" aria-hidden="true">
      {asset && asset !== failedAsset ? <img src={`${import.meta.env.BASE_URL}publisher-marks/${asset}`} loading="lazy" alt="" onError={() => setFailedAsset(asset)} /> : initials || '•'}
    </span>
    <span>{!relationship && <small>{venueLabel}</small>}<strong>{title || (bn?'প্রকাশনার স্থান অজানা':'Venue not supplied')}</strong>
      <small>{publisher || (bn?'প্রকাশক অজানা':'Publisher not supplied')}{relationship && ` · ${relationship}`}</small></span>
  </div>;
}
