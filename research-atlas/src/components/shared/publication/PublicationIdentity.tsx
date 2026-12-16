import { useState } from 'react';

const publisherMarks = new Map([
  ['elsevier', 'elsevier.svg'], ['sage', 'sage.svg'], ['sage publications', 'sage.svg'],
  ['springer nature', 'springer-nature.svg'], ['wiley', 'wiley.svg'], ['john wiley & sons', 'wiley.svg'],
]);
const publisherInitials = new Map([
  ['ieee xplore', 'IEEE'], ['institute of electrical and electronics engineers', 'IEEE'],
  ['association for computing machinery', 'ACM'], ['proceedings of machine learning research', 'PMLR'],
  ['oxford university press', 'OUP'], ['cambridge university press', 'CUP'], ['iop publishing', 'IOP'],
  ['taylor & francis', 'T&F'],
]);

export function PublicationIdentity({ title, publisher, type, relationship }: { title: string; publisher?: string; type?: string; relationship?: string }) {
  const [failedAsset, setFailedAsset] = useState<string>();
  const name = publisher?.trim().toLowerCase() ?? '';
  const asset = publisherMarks.get(name);
  const initials = publisherInitials.get(name) ?? (publisher && /^[A-Z\d]{2,7}$/.test(publisher) ? publisher :
    (publisher || title).trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase());
  const venueLabel = type === 'journal' ? 'Journal' : type === 'conference' ? 'Conference' : type === 'repository' ? 'Repository' : 'Publication venue';
  return <div className="publication-identity">
    <span className="publication-mark" aria-hidden="true">
      {asset && asset !== failedAsset ? <img src={`${import.meta.env.BASE_URL}publisher-marks/${asset}`} loading="lazy" alt="" onError={() => setFailedAsset(asset)} /> : initials || '•'}
    </span>
    <span>{!relationship && <small>{venueLabel}</small>}<strong>{title || 'Venue not supplied'}</strong>
      <small>{publisher || 'Publisher not supplied'}{relationship && ` · ${relationship}`}</small></span>
  </div>;
}
