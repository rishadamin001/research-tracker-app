import type { Paper } from './model';

const commonWords = new Set(['about', 'after', 'also', 'from', 'have', 'into', 'more', 'their', 'this', 'that', 'these', 'they', 'through', 'using', 'were', 'what', 'when', 'where', 'which', 'with', 'your']);

export function matchingPaperTerms(paper: Pick<Paper, 'title' | 'abstract' | 'journal'>, query: string): string[] {
  const words = (value: string) => value.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [];
  const metadata = new Set(words([paper.title, paper.abstract, paper.journal].join(' ')));
  return [...new Set(words(query))].filter(word => !commonWords.has(word) && metadata.has(word));
}
