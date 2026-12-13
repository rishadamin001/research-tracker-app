import { type Paper } from '@/lib/model';
import { orderPapers } from '@/lib/ranking';

export function paperResults(savedPapers: Paper[], papers: Paper[], latestPageIds: Set<string> | null, hideSaved: boolean, order: Parameters<typeof orderPapers>[1]) {
  const savedPapersById = new Map(savedPapers.map(paper => [paper.id, paper]));
  const savedPapersByDoi = new Map(savedPapers.flatMap(paper => paper.doi ? [[paper.doi.toLowerCase(), paper] as const] : []));
  const libraryFull = savedPapers.length >= 2000;
  const findSavedPaper = (paper: Paper) => savedPapersById.get(paper.id) ?? (paper.doi ? savedPapersByDoi.get(paper.doi.toLowerCase()) : undefined);
  const papersInView = papers.filter(paper => !latestPageIds || latestPageIds?.has(paper.id));
  const visible = orderPapers(papersInView.filter(paper => !hideSaved || !findSavedPaper(paper)), order);
  return { libraryFull, findSavedPaper, papersInView, visible, savedPapers, savedPapersById };
}
