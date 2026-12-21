import {
  bibText, doiFrom, escapeBibText, projectReferenceLimit, readBibtexRecords, readRisRecords,
  referenceFileLimit, splitBibNames,
} from './reference-exchange';
import { referenceSchema, type Reference } from './reference-manager';
import { pmidFrom } from './reference-list';

type Format = 'ris' | 'bibtex' | 'csl';
type Name = Reference['authors'][number];
type Draft = Omit<Reference, 'id' | 'type' | 'title'> & { type?: string; title?: string };
const formats: Record<Reference['type'], [string, string]> = {
  'article-journal': ['JOUR', 'article'], book: ['BOOK', 'book'], chapter: ['CHAP', 'incollection'],
  'paper-conference': ['CPAPER', 'inproceedings'], thesis: ['THES', 'thesis'], report: ['RPRT', 'techreport'],
  webpage: ['ELEC', 'online'], dataset: ['DATA', 'dataset'], article: ['GEN', 'misc'],
};
const risTypes = new Map(Object.entries(formats).map(([key, [ris]]) => [ris, key]));
const bibTypes = new Map(Object.entries(formats).map(([key, [, bib]]) => [bib, key]));
risTypes.set('JFULL', 'article-journal').set('CONF', 'paper-conference').set('EBOOK', 'book').set('ECHAP', 'chapter');
bibTypes.set('inbook', 'chapter').set('conference', 'paper-conference').set('report', 'report')
  .set('mastersthesis', 'thesis').set('phdthesis', 'thesis').set('webpage', 'webpage');

// Only copy explicitly supported plain fields. Never merge input objects or use file IDs as local keys.
function text(value: unknown): string | undefined {
  if (value == null) return;
  if (typeof value !== 'string' && !Number.isFinite(value)) throw Error('Expected a text or numeric field.');
  const cleaned = String(value).replace(/[\p{Cc}\s]+/gu, ' ').trim();
  if (/<(?:[!?]|\/?[a-z][^<>]*>)/i.test(cleaned)) throw Error('Remove markup from the metadata.');
  return cleaned || undefined;
}

function date(value?: string) {
  if (!value) return;
  const parts = /^(\d{4})(?:[-/](\d{1,2})(?:[-/](\d{1,2}))?)?\/*$/.exec(value);
  if (!parts) throw Error('Use a year, year-month or full calendar date.');
  return parts.slice(1).filter(Boolean).map(part => part.padStart(2, '0')).join('-');
}

function named(value: string, bib: boolean): Name {
  const raw = value.trim();
  const name = text(bib ? bibText(raw) : raw);
  if (!name) throw Error('Check the empty creator name.');
  if (raw.startsWith('{') && raw.endsWith('}')) return { literal: bib ? name : name.slice(1, -1) };
  if (!bib && name.endsWith(',')) return { literal: name.slice(0, -1).replaceAll(',,', ',') };
  const [family, given, suffix] = name.split(',').map(piece => piece.trim());
  if (suffix !== undefined) return { literal: name }; // Preserve unsupported suffixes without guessing their order.
  if (given !== undefined) return given ? { family, given } : { family };
  if (bib) {
    const words = name.split(' ');
    let last = words.length - 1;
    while (last > 1 && /^\p{Ll}/u.test(words[last - 1])) last--;
    return last ? { family: words.slice(last).join(' '), given: words.slice(0, last).join(' ') } : { family: name };
  }
  // RIS does not mark where an unpunctuated personal or organizational name divides.
  return name.includes(' ') ? { literal: name } : { family: name };
}

function creators(names: string[], bib: boolean) {
  if (names.length > 500) throw Error('Import up to 500 names per list.');
  return names.map(n => named(n, bib));
}

function risRecord(fields: Map<string, string[]>): Draft {
  const get = (...keys: string[]) => text(keys.flatMap(key => fields.get(key) ?? []).find(value => value.trim()));
  const names = (key: string, fallback: string) => creators(fields.get(key) ?? fields.get(fallback) ?? [], false);
  const type = risTypes.get(get('TY')?.toUpperCase() ?? '');
  const first = get('SP'), last = get('EP');
  const accession = get('AN'), source = get('DB') ?? 'RIS import';
  const pmid = pmidFrom(accession, get('ID')) ?? /^PMID\s*:?\s*(\d+)$/i.exec(accession ?? '')?.[1]
    ?? (/^(?:PubMed|MEDLINE)$/i.test(source) && /^\d+$/.test(accession ?? '') ? accession : undefined);
  return {
    type, title: get('TI', 'T1', 'CT') ?? (type === 'book' ? get('BT') : undefined),
    authors: names('AU', 'A1'), editors: names('ED', 'A2'), date: date(get('DA', 'Y1', 'PY')),
    journal: get('JF', 'JO', 'T2', 'JA') ?? (type === 'chapter' ? get('BT') : undefined),
    volume: get('VL'), issue: get('IS'), edition: get('ET'), publisher: get('PB'),
    pages: first && last && first !== last ? first + '-' + last : first,
    doi: get('DO'), pmid, isbn: text(fields.get('SN')?.find(sn => /^(?:\d{3})?\d{9}[\dX]$/i.test(sn.replace(/[ -]/g, '')))),
    url: get('UR'), accessed: date(get('Y2')), source, retrieved: /^Atlas retrieved (.+)$/.exec(get('C8') ?? '')?.[1],
  };
}

function bibRecord(kind: string, fields: Map<string, string>): Draft {
  const get = (...keys: string[]) => text(bibText(keys.map(key => fields.get(key)).find(Boolean)));
  const names = (key: string) => fields.get(key) ? creators(splitBibNames(fields.get(key)), true) : [];
  const year = get('year'), month = get('month');
  const monthNo = month && ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
    .indexOf(month.slice(0, 3).toLowerCase()) + 1;
  return {
    type: bibTypes.get(kind), title: get('title'), authors: names('author'), editors: names('editor'),
    date: date(get('date') ?? (year && month ? year + '-' + (monthNo || month) : year)),
    journal: get('journaltitle', 'journal', 'booktitle'), volume: get('volume'), issue: get('number', 'issue'),
    edition: get('edition'), publisher: get('publisher', 'school', 'institution', 'organization'), pages: get('pages'),
    doi: get('doi'), pmid: get('pmid') ?? pmidFrom(get('accession')), isbn: get('isbn'), url: get('url'), accessed: date(get('urldate')),
    source: get('database') ?? 'BibTeX import', retrieved: get('atlasretrieved'),
  };
}

function object(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Expected a CSL object.');
  if (['__proto__', 'constructor', 'prototype'].some(key => Object.hasOwn(value, key))) throw Error('Unsafe CSL field.');
  return value as Record<string, unknown>;
}

function cslDate(value: unknown) {
  if (value == null) return;
  const d = object(value);
  const parts = d['date-parts'];
  if (parts == null && (d.raw || d.literal)) return date(text(d.raw ?? d.literal));
  if (!Array.isArray(parts) || parts.length !== 1 || !Array.isArray(parts[0]) ||
    parts[0].length < 1 || parts[0].length > 3 || !parts[0].every(v => typeof v === 'string' && /^\d+$/.test(v) || Number.isInteger(v))) {
    throw Error('Check the CSL date-parts array.');
  }
  return date(parts[0].join('-'));
}

function cslNames(value: unknown): Name[] {
  if (value == null) return [];
  if (!Array.isArray(value) || value.length > 500) throw Error('Use an array of up to 500 CSL names.');
  return value.map(person => {
    const name = object(person);
    const literal = text(name.literal);
    if (literal) return { literal };
    const surname = text(name.family);
    if (!surname) throw Error('Each CSL name needs a family or literal field.');
    const family = [text(name['non-dropping-particle']), surname].filter(Boolean).join(' ');
    const given = [text(name.given), text(name['dropping-particle'])].filter(Boolean).join(' ');
    const suffix = text(name.suffix);
    if (suffix) return { literal: [given, family, suffix].filter(Boolean).join(' ') };
    return given ? { family, given } : { family };
  });
}

function cslRecord(value: unknown): Draft {
  const f = object(value);
  const custom = f.custom ? object(f.custom) : undefined;
  return {
    type: text(f.type), title: text(f.title), authors: cslNames(f.author), editors: cslNames(f.editor),
    date: cslDate(f.issued), accessed: cslDate(f.accessed), journal: text(f['container-title']),
    volume: text(f.volume), issue: text(f.issue), pages: text(f.page), edition: text(f.edition), publisher: text(f.publisher),
    doi: text(f.DOI), pmid: text(f.PMID), isbn: text(f.ISBN), url: text(f.URL),
    source: text(custom?.atlasSource ?? f.source) ?? 'CSL JSON import', retrieved: text(custom?.atlasRetrieved),
  };
}

export function parseReferences(raw: string, format: Format): { items: Reference[]; errors: string[] } {
  const items: Reference[] = [];
  const errors: string[] = [];
  const checkCount = (count: number) => {
    if (count > projectReferenceLimit) throw Error('Import up to ' + projectReferenceLimit.toLocaleString() + ' records at a time.');
  };
  function add(read: () => Draft) {
    const index = items.length + errors.length + 1;
    checkCount(index);
    try {
      const draft = read();
      if (!draft.title) throw Error('Missing title.');
      if (!draft.editors?.length) delete draft.editors;
      draft.pmid ??= pmidFrom(draft.url);
      const doi = doiFrom(draft.doi ?? draft.url);
      if (draft.doi && !doi) throw Error('Check the DOI.');
      const result = referenceSchema.safeParse({ ...draft, id: crypto.randomUUID(), doi: doi ?? undefined });
      if (!result.success) {
        const key = result.error.issues[0].path[0];
        throw Error(key === 'type' ? 'Missing or unsupported reference type.' : 'Check the ' + String(key) + ' field.');
      }
      items.push(result.data);
    } catch (error) {
      errors.push('Record ' + index + ' — ' + (error instanceof Error ? error.message : 'Invalid metadata.'));
    }
  }
  try {
    if (raw.length > referenceFileLimit || new TextEncoder().encode(raw).length > referenceFileLimit) throw Error('Import up to 1 MB at a time.');
    const input = raw.replace(/^\uFEFF/, '');
    if (format === 'csl') {
      const parsed: unknown = JSON.parse(input);
      const records = Array.isArray(parsed) ? parsed : [parsed];
      checkCount(records.length);
      for (const record of records) add(() => cslRecord(record));
    } else if (format === 'ris') {
      for (const record of readRisRecords(input, true)) add(() => {
        if (record instanceof Error) throw record;
        return risRecord(record);
      });
    } else {
      for (const record of readBibtexRecords(input, true)) add(() => {
        if (record instanceof Error) throw record;
        return bibRecord(record.type, record.fields);
      });
    }
    if (!items.length && !errors.length) errors.push('No references found in the selected format.');
    return { items, errors };
  } catch (error) {
    const message = error instanceof SyntaxError ? 'Invalid CSL JSON. Check the brackets and commas.' :
      error instanceof Error ? error.message : 'Could not read the file.';
    return { items: [], errors: [message] };
  }
}

const dateParts = (value?: string) => value ? { 'date-parts': [value.split('-').map(Number)] } : undefined;

export function toCslItem(ref: Reference) {
  return {
    id: ref.id, type: ref.type, title: ref.title, author: ref.authors, editor: ref.editors,
    issued: dateParts(ref.date), accessed: dateParts(ref.accessed), 'container-title': ref.journal,
    volume: ref.volume, issue: ref.issue, page: ref.pages, edition: ref.edition, publisher: ref.publisher,
    DOI: ref.doi, PMID: ref.pmid, ISBN: ref.isbn, URL: ref.url,
    custom: { atlasSource: ref.source, atlasRetrieved: ref.retrieved },
  };
}

// Flatten line breaks even in manually entered fields to prevent extra records or tags.
const line = (s: string) => s.replace(/[\p{Cc}\s]+/gu, ' ');

function risExport(ref: Reference) {
  const name = (n: Name) => 'literal' in n ? n.literal.replaceAll(',', ',,') + ',' : n.given ? n.family + ', ' + n.given : n.family;
  const range = /^([a-z]*\d+[a-z]*)-([a-z]*\d+[a-z]*)$/i.exec(ref.pages ?? '');
  const lines: string[] = [];
  const put = (key: string, value?: string) => { if (value) lines.push(key + '  - ' + line(value)); };
  put('TY', formats[ref.type][0]);
  put('TI', ref.title);
  ref.authors.forEach(person => put('AU', name(person)));
  ref.editors?.forEach(person => put('ED', name(person)));
  put('PY', ref.date?.replaceAll('-', '/'));
  put('T2', ref.journal);
  put('VL', ref.volume);
  put('IS', ref.issue);
  put('SP', range?.[1] ?? ref.pages);
  put('EP', range?.[2]);
  put('ET', ref.edition);
  put('PB', ref.publisher);
  put('DO', ref.doi);
  put('AN', ref.pmid && 'PMID: ' + ref.pmid);
  put('SN', ref.isbn);
  put('UR', ref.url);
  put('Y2', ref.accessed?.replaceAll('-', '/'));
  put('DB', ref.source);
  put('C8', ref.retrieved && 'Atlas retrieved ' + ref.retrieved);
  return lines.join('\r\n') + '\r\nER  -';
}

function bibExport(ref: Reference, index: number) {
  const names = (people: Name[]) => people.map(n => 'literal' in n
    ? '{' + escapeBibText(n.literal) + '}'
    : escapeBibText(n.family + ', ' + (n.given ?? ''))).join(' and ');
  const container = ref.type === 'chapter' || ref.type === 'paper-conference' ? 'booktitle' : 'journal';
  const publisher = ref.type === 'thesis' ? 'school' : ref.type === 'report' ? 'institution' : 'publisher';
  const fields = {
    title: ref.title, [container]: ref.journal, [publisher]: ref.publisher,
    year: ref.date?.slice(0, 4), date: ref.date, volume: ref.volume, number: ref.issue, pages: ref.pages,
    edition: ref.edition, doi: ref.doi, pmid: ref.pmid, isbn: ref.isbn, url: ref.url, urldate: ref.accessed,
    database: ref.source, atlasretrieved: ref.retrieved,
  };
  const lines = Object.entries(fields).flatMap(([k, v]) => v ? [k + ' = {' + escapeBibText(v) + '}'] : []);
  if (ref.authors.length) lines.push('author = {' + names(ref.authors) + '}');
  if (ref.editors?.length) lines.push('editor = {' + names(ref.editors) + '}');
  return '@' + formats[ref.type][1] + '{atlas-' + (index + 1) + ',\n  ' + lines.map(line).join(',\n  ') + '\n}';
}

export function serializeReferences(items: Reference[], format: Format): string {
  const checked = items.map(item => {
    const parsed = referenceSchema.safeParse(item);
    if (!parsed.success) throw Error('Check the ' + String(parsed.error.issues[0].path[0]) + ' field before exporting.');
    return parsed.data;
  });
  if (format === 'csl') return JSON.stringify(checked.map(toCslItem), null, 2).replaceAll('<', '\\u003c');
  return format === 'ris' ? checked.map(risExport).join('\r\n\r\n') + '\r\n' : checked.map(bibExport).join('\n\n') + '\n';
}
