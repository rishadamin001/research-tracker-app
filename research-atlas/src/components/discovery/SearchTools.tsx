import { CircleHelp, Globe, SlidersHorizontal } from 'lucide-react';
export type SearchTool = 'filters' | 'tips' | 'databases';
export const searchToolNames = { filters: 'Filters', tips: 'Search tips', databases: 'Search other databases' } as const;
const icons = { filters: SlidersHorizontal, tips: CircleHelp, databases: Globe };
export function SearchTools({ count, onOpen, names=searchToolNames, bn=false, desktopOptions=false }: { names?:Record<SearchTool,string>;bn?:boolean;desktopOptions?:boolean; count: number; onOpen: (tool: SearchTool) => void }) {
  return <div className="search-tools" role="group" aria-label={bn?'অনুসন্ধানের সরঞ্জাম':'Search tools'}>{(Object.keys(icons) as SearchTool[]).map(key=>{
    const Icon=icons[key];
    return <button key={key} type="button" aria-haspopup="dialog" data-tour={key === 'filters' ? desktopOptions?'discover-filters':'discover-mobile-filters' : undefined} className="button secondary small" onClick={()=>onOpen(key)}><Icon size={16}/>{names[key]}{key==='filters' && <span className="filter-count">{count}</span>}</button>;
  })}</div>;
}
