import { Bookmark } from 'lucide-react';
import { useGuided } from '@/components/guided/context';
import { sameBookmark, type ScholarBookmark } from '@/lib/scholar-bookmarks';

export type ScholarBookmarkActions = {
  bookmarks: ScholarBookmark[];
  bookmarksDisabled: boolean;
  onToggleBookmark: (item: ScholarBookmark) => void;
};

export function ScholarBookmarkButton({ item, actions, remove = false }: { item: ScholarBookmark; actions: ScholarBookmarkActions; remove?: boolean }) {
  const { bn } = useGuided();
  const saved = actions.bookmarks.some(record => sameBookmark(record, item));
  const label = bn ? 'লাইব্রেরিতে রাখুন' : 'Save to Library';
  const title = saved ? (bn ? 'লাইব্রেরি থেকে সরান' : 'Unsave from Library') : label;
  return <button type="button" className="button secondary small scholar-bookmark" aria-pressed={saved}
    aria-label={(remove ? title : label) + ' · ' + item.name} title={title} disabled={actions.bookmarksDisabled}
    onClick={() => actions.onToggleBookmark(item)}>
    <Bookmark size={16} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
    {remove ? (bn ? 'সরান' : 'Unsave') : saved ? (bn ? 'রাখা হয়েছে' : 'Saved') : (bn ? 'রাখুন' : 'Save')}
  </button>;
}
