'use client';
import {useGuided} from '@/components/guided/context';


import { searchWebsiteUrl } from '@/lib/links';
import { type Paper } from '@/lib/model';
import { External } from '@/components/shared/External';

export function DiscoverySourceLinks({ paper }: { paper: Paper }) {
  const {bn}=useGuided();
  return (
    <div className="button-row">
      {paper.url && <External href={paper.url}>{(bn?'উৎস খুলুন':'Open source')}</External>}
      {paper.oa && paper.oa !== paper.url && <External href={paper.oa}>{(bn?'বিনামূল্যে পড়ুন':'Read open copy')}</External>}
      {!paper.url && !paper.oa && <External href={searchWebsiteUrl(paper.title)}>{(bn?'শিরোনাম দিয়ে খুঁজুন':'Find source by title')}</External>}
    </div>
  );
}
