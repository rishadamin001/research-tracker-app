import type { Paper } from './model';

// The provider sees only the seed. Apply the builder's extra criteria to every returned page.
export function refinement(query: string) {
  if (query.length > 300) return;
  const match = /^([^"()*]+?)(?: AND \(([^()]+)\))?(?: AND "([^"]+)")?(?: NOT \(([^()]+)\))?$/.exec(query);
  if (!match || !(match[2] || match[3] || match[4])) return;
  const seed = match[1].trim();
  const alternatives = match[2]?.toLowerCase().split(' or ');
  const required = seed.toLowerCase().split(/\s+/);
  const exact = match[3]?.toLowerCase();
  const excluded = match[4]?.toLowerCase();
  return {
    seed,
    accepts(paper: Pick<Paper,'title'|'abstract'>) {
      const text = [paper.title, paper.abstract].join(' ').toLowerCase();
      return required.every(term => text.includes(term)) && (!alternatives || alternatives.some(term => text.includes(term)))
        && (!exact || text.includes(exact)) && (!excluded || !text.includes(excluded));
    },
  };
}
