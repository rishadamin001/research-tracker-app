import {useGuided} from '@/components/guided/context';
import type { Paper } from '@/lib/model';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { PaperImpact, PublicationIdentity } from '@/components/shared/publication/RankingControls';
import { PaperPublished } from './PaperPublished';
import { DiscoverySourceLinks } from './DiscoverySourceLinks';

export function PaperPreview({ paper, onClose, actions }: { paper: Paper; onClose: () => void; actions?: ReactNode }) {
  const {bn}=useGuided();
  return <AtlasDialog title={(bn?'গবেষণাপত্রের প্রথম ঝলক':'Paper preview')} sheet onClose={onClose}>
    <h3>{paper.title}</h3>
    <p>{paper.authors || (bn?'লেখকের নাম পাওয়া যায়নি':'Authors not supplied')} · <PaperPublished paper={paper} /> · {paper.source}</p>
    <PublicationIdentity title={paper.journal} publisher={paper.publisher} type={paper.venueType} />
    <h4>{(bn?'সারসংক্ষেপ':'Abstract')}</h4><p>{paper.abstract || (bn?'এই ডেটাবেস সারসংক্ষেপ দেয়নি।':'This database did not supply an abstract.')}</p>
    <PaperImpact paper={paper} />
    {paper.doi && <p className="muted">DOI {paper.doi}</p>}
    <DiscoverySourceLinks paper={paper} />
    {actions}
  </AtlasDialog>;
}
import type { ReactNode } from 'react';
