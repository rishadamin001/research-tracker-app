import { CalendarDays, Compass, FileCheck2, LibraryBig, Search } from 'lucide-react';

export const tools = [
  { id: 'guide', label: 'Publishing guide', icon: Compass },
  { id: 'match', label: 'Journal Match', icon: Search },
  { id: 'venues', label: 'Venue finder', icon: LibraryBig },
  { id: 'conferences', label: 'Conference finder', icon: CalendarDays },
  { id: 'submission', label: 'Submission & reviewer replies', icon: FileCheck2 },
] as const;
export type PublishTool = typeof tools[number]['id'] | 'catalogue' | 'basics';
export function publishToolFromHash(hash: string): PublishTool {
  const tool = new URLSearchParams(hash.split('?')[1]).get('tool');
  if (tool === 'catalogue' || tool === 'basics') return tool;
  return tools.find(item => item.id === tool)?.id ?? 'guide';
}
