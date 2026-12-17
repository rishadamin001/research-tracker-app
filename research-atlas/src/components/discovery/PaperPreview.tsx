import type { Paper } from '@/lib/model';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { PaperImpact, PublicationIdentity } from '@/components/shared/publication/RankingControls';
import { PaperPublished } from './PaperPublished';
import { DiscoverySourceLinks } from './DiscoverySourceLinks';

export function PaperPreview({ paper, onClose, actions }: { paper: Paper; onClose: () => void; actions?: ReactNode }) {
  return <AtlasDialog title="Paper preview" sheet onClose={onClose}>
    <h3>{paper.title}</h3>
    <p>{paper.authors || 'Authors not supplied'} · <PaperPublished paper={paper} /> · {paper.source}</p>
    <PublicationIdentity title={paper.journal} publisher={paper.publisher} type={paper.venueType} />
    <h4>Abstract</h4><p>{paper.abstract || 'This database did not supply an abstract.'}</p>
    <PaperImpact paper={paper} />
    {paper.doi && <p className="muted">DOI {paper.doi}</p>}
    <DiscoverySourceLinks paper={paper} />
    {actions}
  </AtlasDialog>;
}
import type { ReactNode } from 'react';
