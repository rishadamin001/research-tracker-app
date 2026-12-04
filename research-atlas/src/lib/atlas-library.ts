import { z } from 'zod';
import { normalizeDoi, paperSchema, type Paper, type Project } from './model';
import { orderPapers, type PaperOrder } from './ranking';
import { refreshWritingCitationsForPaper } from './writing-studio';
import { bibliographyMetadata } from './bibliography-metadata';

export type LibraryLink = { projectId: string; projectTitle: string; paperId: string; paper: Paper };
export type LibraryEntry = { key: string; paper: Paper; links: LibraryLink[]; tags: string[]; sources: string[] };

export function libraryIdentity(paper: Pick<Paper, 'doi' | 'id'>) {
  if (paper.doi) { try { return `doi:${normalizeDoi(paper.doi)}`; } catch { /* Retain an unrecognized DOI as metadata; do not merge by it. */ } }
  return `id:${paper.id}`;
}

export function libraryPaper(paper: Paper): Paper {
  return { ...paper, notes: '', researchProblem: '', dataset: '', finding: '', methods: '', limitations: '',
    locator: '', decision: 'unreviewed', reason: '', screeningEvents: undefined, screeningDraft: undefined,
    evidenceClaims: undefined, libraryLinkProvenance: undefined };
}

export const retainedReferencesSchema = z.array(z.object({ key: z.string().min(1), paper: paperSchema }))
  .transform(records => records.map(({ key, paper }) => ({ key, paper: libraryPaper(paper) })));
export type RetainedReference = z.infer<typeof retainedReferencesSchema>[number];

export function mergeRetainedReferences(existing: RetainedReference[], incoming: RetainedReference[]) {
  return [...new Map([...incoming, ...existing].map(record => [record.key, record])).values()];
}

export function retainDeletedProjectReferences(retained: RetainedReference[], deleted: Project, remaining: Project[]) {
  const stillLinked = new Set(collectLibrary(remaining).map(entry => entry.key));
  const records = collectLibrary([deleted]).filter(entry => !stillLinked.has(entry.key))
    .map(({ key, paper }) => ({ key, paper: libraryPaper(paper) }));
  return mergeRetainedReferences(records, retained);
}

export function collectLibrary(projects: Project[], retained: RetainedReference[] = []): LibraryEntry[] {
  const entries = new Map<string, LibraryEntry>();
  for (const project of projects) for (const [index, paper] of project.papers.entries()) {
    const identity = libraryIdentity(paper);
    const key = identity === 'id:' ? `unidentified:${project.id}:${index}` : identity;
    let entry = entries.get(key);
    if (!entry) { entry = { key, paper, links: [], tags: [], sources: [] }; entries.set(key, entry); }
    entry.links.push({ projectId: project.id, projectTitle: project.title, paperId: paper.id, paper });
    entry.tags = [...new Set([...entry.tags, ...(paper.tags ?? [])])];
    if (!entry.sources.includes(paper.source)) entry.sources.push(paper.source);
  }
  for (const { key, paper } of retained) {
    if (!entries.has(key)) entries.set(key, { key, paper, links: [], tags: paper.tags ?? [], sources: [paper.source] });
  }
  return [...entries.values()];
}

export function filterLibrary(entries: LibraryEntry[], search: string, projectId: string, status: string, order: PaperOrder) {
  const query = search.trim().toLocaleLowerCase();
  const selected = entries.filter(entry => {
    const links = projectId ? entry.links.filter(link => link.projectId === projectId) : entry.links;
    const papers = entry.links.length === 0 && !projectId ? [entry.paper] : links.map(link => link.paper);
    return papers.length > 0 && (!status || papers.some(paper => (paper.readingStatus ?? 'unread') === status))
      && (!query || [...papers.flatMap(paper => [paper.title, paper.authors, paper.doi ?? '', paper.journal]), ...entry.tags].join(' ').toLocaleLowerCase().includes(query));
  });
  // Reuse the existing, tested quartile/date/cost ordering without conflating distinct records sharing an id.
  const byKey = new Map(selected.map(entry => [entry.key, entry]));
  return orderPapers(selected.map(entry => ({ ...entry.paper, id: entry.key })), order).map(paper => byKey.get(paper.id)!);
}

export function linkLibraryEntry(projects: Project[], entry: LibraryEntry, targetProjectId: string): Project[] {
  const target = projects.find(project => project.id === targetProjectId);
  if (!target) throw Error('Choose an existing project to link this reference.');
  if (entry.key.startsWith('unidentified:')) throw Error('This reference needs a usable DOI or record identifier before it can be linked across projects.');
  if (target.papers.some(paper => libraryIdentity(paper) === entry.key)) return projects;
  if (target.papers.some(paper => paper.id === entry.paper.id)) throw Error('Another reference in this project uses that record identifier. Review the conflicting metadata before linking.');
  if (target.papers.length >= 2000) throw Error('This project has reached its 2,000-reference limit.');
  if (entry.tags.length > 20) throw Error('This source has more than 20 combined tags. Save a smaller tag list before linking it.');
  const origin = entry.links[0];
  if (origin && !projects.some(project => project.id === origin.projectId && project.papers.some(paper => paper.id === origin.paperId))) throw Error('This reference changed. Reopen the Library before linking it.');
  const paper = paperSchema.parse({ ...libraryPaper(entry.paper),
    readingStatus: entry.paper.readingStatus ?? 'unread', tags: entry.tags,
    libraryLinkProvenance: origin ? { fromProjectId: origin.projectId, fromProjectTitle: origin.projectTitle, linkedAt: new Date().toISOString() } : undefined,
  });
  return projects.map(project => project.id === targetProjectId ? { ...project, papers: [...project.papers, paper] } : project);
}

export function updateLibraryEntry(projects: Project[], key: string, patch: Pick<Partial<Paper>, 'readingStatus' | 'tags'>): Project[] {
  const validated = paperSchema.shape.tags.safeParse(patch.tags);
  if (!validated.success) throw Error('Use at most 20 tags, each between 1 and 60 characters.');
  if (patch.readingStatus !== undefined && !['unread', 'reading', 'read'].includes(patch.readingStatus)) throw Error('Choose a recognized reading status.');
  const entry = collectLibrary(projects).find(item => item.key === key);
  if (!entry) throw Error('This reference changed. Reopen the Library before editing it.');
  const linkedPapers = new Set(entry.links.map(link => link.paper));
  const normalized = { ...(patch.readingStatus !== undefined ? { readingStatus: patch.readingStatus } : {}), ...(patch.tags !== undefined ? { tags: validated.data } : {}) };
  return projects.map(project => {
    let changed = false;
    const papers = project.papers.map(paper => {
      if (!linkedPapers.has(paper)) return paper;
      changed = true;
      return { ...paper, ...normalized };
    });
    return changed ? { ...project, papers } : project;
  });
}

export function parseLibraryTags(raw: string) {
  return [...new Set(raw.split(',').map(tag => tag.trim()).filter(Boolean))];
}

export function referenceMetadataFields(paper: Paper) {
  return {
    title: paper.title,
    authors: paper.referenceAuthors?.join('\n') || paper.authors,
    year: paper.year === null ? '' : String(paper.year),
    journal: paper.journal,
    publisher: paper.publisher ?? '',
  };
}

export type ReferenceMetadataFields = ReturnType<typeof referenceMetadataFields>;

export function correctLibraryMetadata(projects: Project[], link: LibraryLink, fields: ReferenceMetadataFields, refreshDraft: boolean, at = new Date().toISOString()) {
  const project = projects.find(item => item.id === link.projectId);
  const matches = project?.papers.filter(paper => paper.id === link.paperId) ?? [];
  const [original] = matches;
  if (!project || !original?.id.trim() || matches.length !== 1) throw Error('This project copy needs a unique reference identifier. Review the saved records before editing it.');
  const base = referenceMetadataFields(link.paper);
  if (libraryIdentity(original) !== libraryIdentity(link.paper) || JSON.stringify(referenceMetadataFields(original)) !== JSON.stringify(base)) {
    throw Error('The reference changed while you were editing. Reopen its details to see the current values.');
  }
  const title = fields.title.trim();
  if (!title) throw Error('Enter a title for this reference.');
  const yearText = fields.year.trim();
  if (yearText !== base.year && yearText && !/^\d{4}$/.test(yearText)) throw Error('Enter a four-digit publication year or leave it blank.');
  const year = yearText ? Number(yearText) : null;
  const journal = fields.journal === base.journal ? original.journal : fields.journal.trim();
  const publisher = fields.publisher.trim() || undefined;
  const authorsChanged = fields.authors !== base.authors;
  const authors = fields.authors.split(/\r?\n/).map(author => author.trim()).filter(Boolean);
  const metadata = original.bibliographyMetadata;
  const corrected = {
    ...original, title, year, journal, publisher,
    bibliographyMetadata: metadata && bibliographyMetadata({
      ...metadata,
      authors: authorsChanged ? undefined : metadata.authors,
      publicationMonth: year !== original.year ? undefined : metadata.publicationMonth,
      journalAbbreviation: journal !== original.journal ? undefined : metadata.journalAbbreviation,
    }),
    ...(authorsChanged && { authors: authors.join(', '), referenceAuthors: authors.length ? authors : undefined }),
    ...(year !== original.year && { publicationDate: undefined }),
    ...(journal !== original.journal && { issns: undefined, journalQuartile: undefined, journalFee: undefined, inDoaj: undefined }),
  };
  if (!paperSchema.safeParse(corrected).success) throw Error('Check the field lengths and use one author name of up to 500 characters per line.');
  const writingStudio = refreshDraft ? refreshWritingCitationsForPaper(project, original, corrected, at) : project.writingStudio;
  return projects.map(item => item === project ? { ...project, papers: project.papers.map(paper => paper === original ? corrected : paper), writingStudio } : item);
}
