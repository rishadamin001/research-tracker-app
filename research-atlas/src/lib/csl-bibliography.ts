import CSL from 'citeproc';
import sourceData from '../assets/csl/sources.json';
import { normalizeDoi, type Paper, type Project } from './model';
import { citationReferenceTypes, citationSourceUrl, currentWritingStudio, manuscriptMarkdown, type WritingCitation } from './writing-studio';
import { draftCitationPattern, readDraftCitation } from './citation-markers';

export const cslBibliographyStyles = {
  apa: 'APA 7',
  ieee: 'IEEE',
  vancouver: 'Vancouver (NLM citation-sequence)',
} as const;

export type CslBibliographyStyle = keyof typeof cslBibliographyStyles;
export type CslName = { family: string; given?: string; literal?: never } | { literal: string; family?: never; given?: never };
export type CslDate = readonly [year: number] | readonly [year: number, month: number] | readonly [year: number, month: number, day: number];
export type CslReference = {
  id: string;
  type: 'article' | 'article-journal' | 'book' | 'chapter' | 'paper-conference' | 'report' | 'thesis' | 'webpage';
  title: string;
  authors?: readonly CslName[];
  editors?: readonly CslName[];
  issued?: CslDate;
  containerTitle?: string;
  containerTitleShort?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  doi?: string;
  url?: string;
  publisher?: string;
  publisherPlace?: string;
  edition?: string;
};

export type CslBibliographyEntry = { id: string; text: string };

function itemType(paper: Pick<Paper, 'workType' | 'venueType'>): CslReference['type'] {
  switch (paper.workType) {
    case 'book': return 'book';
    case 'book-chapter': case 'chapter': return 'chapter';
    case 'proceedings-article': case 'conference-paper': return 'paper-conference';
    case 'dissertation': case 'thesis': return 'thesis';
    case 'report': return 'report';
    case 'journal-article': return 'article-journal';
    default: return paper.venueType === 'journal' ? 'article-journal' : 'article';
  }
}

function citedDate(snapshot: WritingCitation['sourceSnapshot']): CslDate | undefined {
  const { year, publicationDate, bibliographyMetadata } = snapshot;
  if (publicationDate) {
    const [dateYear, month, day] = publicationDate.split('-').map(Number);
    if (year === null || year === dateYear) return [dateYear, month, day];
  }
  if (year == null || !Number.isInteger(year) || year <= 0) return undefined;
  return bibliographyMetadata?.publicationMonth ? [year, bibliographyMetadata.publicationMonth] : [year];
}

export function citationCslReference(project: Pick<Project, 'papers'>, citation: WritingCitation): CslReference {
  const snapshot = citation.sourceSnapshot;
  const metadata = snapshot.bibliographyMetadata;
  const authorNames = snapshot.referenceAuthors?.length ? snapshot.referenceAuthors : [snapshot.authors];
  let doi: string | undefined;
  try { if (snapshot.doi) doi = normalizeDoi(snapshot.doi); } catch { /* The source link is the fallback. */ }
  const venue = snapshot.journal.trim();
  return {
    id: citation.id,
    type: itemType(citationReferenceTypes(project, citation)),
    title: snapshot.title,
    authors: metadata?.authors ?? authorNames.filter(author => author.trim()).map(literal => ({ literal })),
    issued: citedDate(snapshot),
    containerTitle: venue && venue !== 'Source not supplied' ? venue : undefined,
    containerTitleShort: metadata?.journalAbbreviation,
    volume: metadata?.volume,
    issue: metadata?.issue,
    pages: metadata?.pages,
    publisher: snapshot.publisher,
    ...(doi ? { doi } : { url: citationSourceUrl(citation) }),
  };
}

const locale = sourceData.locale.join('\n');

function citeprocItem(reference: CslReference, id: string): Record<string, unknown> {
  const names = (people: readonly CslName[] | undefined) => people?.map(person => person.literal === undefined
    ? { family: person.family, given: person.given }
    : { literal: person.literal });

  return {
    id,
    type: reference.type,
    title: reference.title,
    author: names(reference.authors),
    editor: names(reference.editors),
    issued: reference.issued ? { 'date-parts': [[...reference.issued]] } : undefined,
    'container-title': reference.containerTitle,
    'container-title-short': reference.containerTitleShort,
    volume: reference.volume,
    issue: reference.issue,
    page: reference.pages,
    DOI: reference.doi,
    URL: reference.url,
    publisher: reference.publisher,
    'publisher-place': reference.publisherPlace,
    edition: reference.edition,
  };
}

function citationEngine(style: CslBibliographyStyle, references: readonly CslReference[]) {
  if (new Set(references.map(reference => reference.id)).size !== references.length) {
    throw Error('Each bibliography reference needs a distinct identifier.');
  }

  // Give Citeproc internal IDs and preserve the caller's stable source IDs in its output order.
  const records = new Map(references.map((reference, index) => {
    const engineId = `atlas-reference-${index + 1}`;
    return [engineId, { id: reference.id, item: citeprocItem(reference, engineId) }];
  }));
  const engine = new CSL.Engine({
    retrieveLocale: () => locale,
    retrieveItem: id => {
      const record = records.get(id);
      if (!record) throw Error('The citation formatter requested an unknown reference.');
      return record.item;
    },
  }, sourceData[style].join('\n'), 'en-US');
  engine.setOutputFormat('text');
  return { engine, records };
}

export function formatCslBibliography(style: CslBibliographyStyle, references: readonly CslReference[]): CslBibliographyEntry[] {
  if (!references.length) return [];
  const { engine, records } = citationEngine(style, references);
  engine.updateItems([...records.keys()]);
  const result = engine.makeBibliography();
  if (!result || result[1].length !== references.length) throw Error('Could not format every bibliography reference.');
  const [{ entry_ids: ids }, entries] = result;
  return entries.map((text, index) => {
    const [engineId, ...extraIds] = ids[index] ?? [];
    const record = records.get(engineId);
    if (!record || extraIds.length) throw Error('Could not match a formatted entry to its source.');
    return { id: record.id, text: text.trim() };
  });
}


export function styledManuscriptMarkdown(project: Project, style: CslBibliographyStyle, includeEvidenceAppendix = false) {
  const citations = currentWritingStudio(project).citations.slice().sort((a, b) => a.number - b.number);
  if (!citations.length) return manuscriptMarkdown(project, undefined, includeEvidenceAppendix);
  const references = citations.map(citation => citationCslReference(project, citation));
  const { engine, records } = citationEngine(style, references);
  const ids = [...records.keys()];
  const byNumber = new Map(citations.map((citation, index) => [citation.number, ids[index]]));
  const clusters: Parameters<typeof engine.rebuildProcessorState>[0] = [];
  const used = new Set<string>();
  function itemsFor(value: string) {
    const parts = readDraftCitation(value);
    if (!parts.length || parts.some(part => !byNumber.has(part.number))) return [];
    return parts.map(({ number, label, locator }) => ({ id: byNumber.get(number)!, label, locator }));
  }
  // Read only the manuscript body, so numbers inside notes or bibliographies
  // do not count as in-text citations.
  manuscriptMarkdown(project, {
    body: draft => {
      for (const match of draft.matchAll(draftCitationPattern())) {
        const citationItems = itemsFor(match[0]);
        if (!citationItems.length) continue;
        citationItems.forEach(item => used.add(item.id));
        clusters.push({ citationID: `citation-${clusters.length}`, citationItems, properties: { noteIndex: 0 } });
      }
      return draft;
    },
    bibliography: '',
    citationLabel: number => `[${number}]`,
  });
  const rendered = engine.rebuildProcessorState(clusters, 'text', ids.filter(id => !used.has(id)));
  const bibliography = engine.makeBibliography();
  if (!bibliography || rendered.length !== clusters.length) throw Error('Could not format the manuscript citations.');
  const firstLabels = new Map<string, string>();
  rendered.forEach((entry, index) => {
    const { citationItems } = clusters[index];
    if (citationItems.length !== 1 || citationItems[0].locator) return;
    const id = citationItems[0].id;
    if (!firstLabels.has(id)) firstLabels.set(id, entry[2]);
  });
  let index = 0;
  return manuscriptMarkdown(project, {
    body: draft => draft.replace(draftCitationPattern(), value => itemsFor(value).length ? rendered[index++][2] : value),
    bibliography: bibliography[1].map(entry => entry.trim()).join('\n\n'),
    citationLabel: number => firstLabels.get(byNumber.get(number) ?? '') ?? `(draft reference ${number})`,
  }, includeEvidenceAppendix);
}
