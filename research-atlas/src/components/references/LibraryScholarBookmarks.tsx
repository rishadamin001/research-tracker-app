import { useRef } from 'react';
import { ArrowRight, Building2, Users } from 'lucide-react';
import { useGuided } from '@/components/guided/context';
import { InstitutionArtwork } from '@/components/discovery/ScholarLanding';
import { ScholarBookmarkButton, type ScholarBookmarkActions } from '@/components/discovery/ScholarBookmarkButton';
import { ScholarPortrait } from '@/components/discovery/ScholarPortrait';
import type { ScholarRoute } from '@/components/workspace/useAtlasNavigation';
import { bookmarkKey, type ScholarBookmarkPages } from '@/lib/scholar-bookmarks';

export default function LibraryScholarBookmarks({ category, actions, navigate }: {
  category: ScholarBookmarkPages;
  actions: ScholarBookmarkActions;
  navigate: (route: ScholarRoute) => void;
}) {
  const { bn, active } = useGuided();
  const heading = useRef<HTMLHeadingElement>(null);
  const researchers = category === 'researchers';
  const title = researchers ? (bn ? 'সংরক্ষিত গবেষক' : 'Saved researchers') : (bn ? 'সংরক্ষিত প্রতিষ্ঠান' : 'Saved institutions');
  const records = actions.bookmarks.filter(item => item.kind === (researchers ? 'researcher' : 'institution'));
  const Icon = researchers ? Users : Building2;
  const remove = { ...actions, onToggleBookmark: (item: Parameters<typeof actions.onToggleBookmark>[0]) => {
    heading.current?.focus({ preventScroll: true });
    actions.onToggleBookmark(item);
  } };
  return <section aria-labelledby="library-scholars-heading">
    <h2 id="library-scholars-heading" ref={heading} tabIndex={-1}>{title}</h2>
    {records.length === 0 ? <div className="panel">
      <h3>{researchers ? (bn ? 'এখনো কোনো গবেষক রাখেননি' : 'No saved researchers yet') : (bn ? 'এখনো কোনো প্রতিষ্ঠান রাখেননি' : 'No saved institutions yet')}</h3>
      <p>{bn ? 'গবেষক ও প্রতিষ্ঠান খোঁজার পাতায় পছন্দের রেকর্ড রাখুন।' : 'Find researchers or institutions in Scholar Explorer and choose Save.'}</p>
      <button type="button" className="button secondary" onClick={() => navigate({})}><Icon size={16} aria-hidden="true" />{bn ? 'গবেষক ও প্রতিষ্ঠান খুঁজুন' : 'Open Scholar Explorer'}</button>
    </div> : <ul className="library-scholar-list">
      {records.map(item => {
        const key = bookmarkKey(item);
        const action = item.kind === 'researcher' ? (bn ? 'প্রোফাইল দেখুন' : 'View profile') : (bn ? 'প্রতিষ্ঠান দেখুন' : 'Explore institution');
        const detail = item.kind === 'researcher' ? item.affiliations.join(' · ') : [item.city, item.country].filter(Boolean).join(', ');
        return <li key={item.kind + ':' + key} className="panel library-scholar-card">
          <div className="library-scholar-title">
            {item.kind === 'researcher' ? <ScholarPortrait scholar={item} /> : <InstitutionArtwork />}
            <div><h3>{item.name}</h3>{detail && <p>{detail}</p>}
              {item.kind === 'researcher' && item.topics.length > 0 && <p>{item.topics.join(' · ')}</p>}</div>
          </div>
          <div className="button-row">
            <button type="button" className="button secondary small" aria-label={action + ' · ' + item.name}
              onClick={() => navigate(item.kind === 'researcher' ? { author: key } : { institution: key })}>
              {action}<ArrowRight size={16} aria-hidden="true" />
            </button>
            {active && <>
              {item.kind === 'researcher' && <button type="button" className="text-button"
                onClick={() => navigate({ author: key, task: 'publications' })}>
                {bn ? 'প্রকাশনাগুলো দেখুন' : 'Browse publications'}
              </button>}
              <button type="button" className="text-button"
                onClick={() => navigate(item.kind === 'researcher' ? { author: key, task: 'topic' } : { institution: key, task: 'topic' })}>
                {item.kind === 'researcher'
                  ? (bn ? 'আমার বিষয়ের প্রকাশনা খুঁজুন' : 'Find publications on my topic')
                  : (bn ? 'আমার বিষয়ের গবেষক খুঁজুন' : 'Find researchers in my subject')}
              </button>
            </>}
            <ScholarBookmarkButton remove item={item} actions={remove} />
          </div>
        </li>;
      })}
    </ul>}
  </section>;
}
