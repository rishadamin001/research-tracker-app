import { Extension, Node, type JSONContent } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import type { Token } from 'marked';
import { manuscriptEmphasis, manuscriptInline } from '@/lib/manuscript-inline';
import { draftCitationPattern, readDraftCitation } from '@/lib/citation-markers';
import { formatManuscriptTable, manuscriptTableAt, type TableAlignment } from '@/lib/manuscript-table';

const citationNode = Node.create({
  name: 'atlasCitation',
  inline: true,
  group: 'inline',
  atom: true,
  marks: '',
  addAttributes() { return { marker: { default: '', rendered: false } }; },
  renderHTML({ node }) {
    const marker = String(node.attrs.marker);
    return ['button', { type: 'button', contenteditable: 'false', class: 'manuscript-citation',
      'data-citation-marker': marker, 'aria-haspopup': 'dialog', 'aria-label': 'Open citation ' + marker }, marker];
  },
  renderText({ node }) { return String(node.attrs.marker); },
});

const sourceBullet = Extension.create({
  name: 'atlasSourceBullet',
  addGlobalAttributes() {
    return [
      { types: ['bulletList'], attributes: { atlasBullet: { default: '-', rendered: false } } },
      { types: ['bold', 'italic'], attributes: { atlasDelimiter: { default: null, rendered: false } } },
      { types: ['table'], attributes: { atlasTableSource: { default: null, rendered: false } } },
      { types: ['tableHeader', 'tableCell'], attributes: {
        atlasAlignment: { default: null, renderHTML: attrs => attrs.atlasAlignment ? { 'data-cell-align': attrs.atlasAlignment } : {} },
      } },
    ];
  },
});

export const manuscriptExtensions = [
  StarterKit.configure({ code: false, codeBlock: false, horizontalRule: false, gapcursor: false,
    link: false, strike: false, underline: false, trailingNode: false, dropcursor: false }),
  Table.extend({
    // Atlas styles tables through its stylesheet so the Pages content policy stays strict.
    renderHTML() { return ['div', { class: 'tableWrapper' }, ['table', ['tbody', 0]]]; },
  }).configure({ View: null }), TableRow, TableCell.extend({ content: 'paragraph' }),
  TableHeader.extend({ content: 'paragraph' }), citationNode, sourceBullet,
];

type FormatMark = NonNullable<JSONContent['marks']>[number];
function text(value: string, marks: FormatMark[] = []): JSONContent[] {
  return value ? [{ type: 'text', text: value, marks }] : [];
}

function citationText(value: string, citations: ReadonlySet<number>, marks: FormatMark[] = []): JSONContent[] {
  if (!citations.size) return text(value, marks);
  const nodes: JSONContent[] = [];
  let offset = 0;
  for (const match of value.matchAll(draftCitationPattern())) {
    const marker = match[0];
    if (!readDraftCitation(marker).every(part => citations.has(part.number))) continue;
    nodes.push(...text(value.slice(offset, match.index), marks), { type: 'atlasCitation', attrs: { marker }, marks });
    offset = match.index + marker.length;
  }
  return [...nodes, ...text(value.slice(offset), marks)];
}

function inlineTokens(tokens: Token[], citations: ReadonlySet<number>, marks: FormatMark[] = []): JSONContent[] {
  return tokens.flatMap(token => {
    const emphasis = manuscriptEmphasis(token);
    if (!emphasis) return token.type === 'text' ? citationText(token.raw, citations, marks) : text(token.raw, marks);
    const type = emphasis.type === 'strong' ? 'bold' : 'italic';
    if (marks.some(mark => mark.type === type)) return text(token.raw, marks);
    const atlasDelimiter = emphasis.raw.slice(0, emphasis.type === 'strong' ? 2 : 1);
    return inlineTokens(emphasis.tokens, citations, [...marks, { type, attrs: { atlasDelimiter } }]);
  });
}

function inline(value: string, citations: ReadonlySet<number>): JSONContent[] {
  const nodes = inlineTokens(manuscriptInline(value), citations);
  return inlineSource(nodes) === value ? nodes : citationText(value, citations);
}

export function manuscriptContent(source: string, citations: ReadonlySet<number>, plain = false): JSONContent {
  const content: JSONContent[] = [];
  let fence = '';
  const lines = source.split('\n');
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const marker = /^\s*(```+|~~~+)/.exec(line)?.[1];
    const literal = plain || Boolean(fence || marker);
    if (marker && !plain) fence = fence ? (marker[0] === fence[0] && marker.length >= fence.length ? '' : fence) : marker;
    const table = !literal && manuscriptTableAt(lines, index);
    if (table && table.rows.length <= 40 && table.rows[0].length <= 12) {
      content.push({ type: 'table', attrs: { atlasTableSource: { raw: table.raw, canonical: formatManuscriptTable(table.rows, table.alignment) } },
        content: table.rows.map((row, i) => ({ type: 'tableRow', content: row.map((cell, col) => ({
          type: i === 0 ? 'tableHeader' : 'tableCell', attrs: { atlasAlignment: table.alignment[col] },
          content: [{ type: 'paragraph', content: inline(cell, citations) }],
        })) })),
      });
      index = table.end - 1;
      continue;
    }
    const block = literal ? null : /^(#{1,6}|>|[-+*]|\d{1,9}\.) ([\s\S]*)$/.exec(line);
    const prefix = block?.[1] ?? '';
    const value = block?.[2] ?? line;
    const paragraph: JSONContent = { type: 'paragraph', content: plain
      ? citationText(value, citations) : literal ? text(value) : inline(value, citations) };
    const ordered = /^\d/.test(prefix) && String(Number.parseInt(prefix, 10)) + '.' === prefix;
    const bullet = /^[-+*]$/.test(prefix);
    if (prefix.startsWith('#')) content.push({ ...paragraph, type: 'heading', attrs: { level: prefix.length } });
    else if (prefix === '>') content.push({ type: 'blockquote', content: [paragraph] });
    else if (ordered || bullet) {
      const type = ordered ? 'orderedList' : 'bulletList';
      const start = ordered ? Number.parseInt(prefix, 10) : 0;
      const item = { type: 'listItem', content: [paragraph] };
      const previous = content.at(-1);
      const consecutive = previous?.type === type && previous.content &&
        (ordered ? previous.attrs?.start + previous.content.length === start : previous.attrs?.atlasBullet === prefix);
      if (consecutive) previous.content!.push(item);
      else content.push({ type, attrs: ordered ? { start } : { atlasBullet: prefix }, content: [item] });
    } else content.push(block ? { type: 'paragraph', content: inline(line, citations) } : paragraph);
  }
  return { type: 'doc', content };
}

const wordSegmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'word' }) : undefined;

export function manuscriptWordCount(source: string, citations: ReadonlySet<number>): number {
  function readableText(node: JSONContent): string {
    if (node.type === 'text') return node.text ?? '';
    if (node.type === 'atlasCitation' || node.type === 'hardBreak') return ' ';
    const inline = node.type === 'paragraph' || node.type === 'heading';
    return (node.content ?? []).map(readableText).join(inline ? '' : ' ');
  }
  const value = readableText(manuscriptContent(source, citations));
  if (!wordSegmenter) return value.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)?.length ?? 0;
  let words = 0;
  for (const segment of wordSegmenter.segment(value)) if (segment.isWordLike) words++;
  return words;
}

function inlineSource(nodes: JSONContent[]) {
  const symbols: Record<string, string> = { bold: '**', italic: '*' };
  let source = '';
  let current: string[] = [];
  for (const node of [...nodes, {}]) {
    const marks = ['bold', 'italic'].flatMap(type => {
      const mark = node.marks?.find(item => item.type === type);
      return mark ? [mark.attrs?.atlasDelimiter ?? symbols[type]] as string[] : [];
    });
    const retained = current.findIndex((mark, i) => marks[i] !== mark);
    const shared = retained < 0 ? current.length : retained;
    source += current.slice(shared).reverse().join('');
    source += marks.slice(shared).join('');
    current = marks;
    if (node.type === 'atlasCitation') source += node.attrs?.marker ?? '';
    else if (node.type === 'hardBreak') source += '\n';
    else source += node.text ?? '';
  }
  return source;
}

export function manuscriptSource(node: JSONContent): string {
  const blocks = node.content ?? [];
  switch (node.type) {
    case 'heading': return '#'.repeat(node.attrs?.level ?? 3) + ' ' + inlineSource(blocks);
    case 'paragraph': return inlineSource(blocks);
    case 'table': {
      const rows = blocks.map(row => (row.content ?? []).map(cell => manuscriptSource(cell).trim().replace(/(?<!\\)\|/g, '\\|')));
      const alignment = blocks[0]?.content?.map(cell => cell.attrs?.atlasAlignment as TableAlignment) ?? [];
      const canonical = formatManuscriptTable(rows, alignment);
      const original = node.attrs?.atlasTableSource;
      return original?.canonical === canonical ? original.raw : canonical;
    }
    case 'blockquote': return blocks.flatMap(block => manuscriptSource(block).split('\n')).map(line => '> ' + line).join('\n');
    case 'orderedList':
    case 'bulletList': return blocks.map((item, i) => {
      const prefix = node.type === 'orderedList' ? (i + (node.attrs?.start ?? 1)) + '.' : node.attrs?.atlasBullet ?? '-';
      const lines = manuscriptSource(item).split('\n');
      return [prefix + ' ' + lines[0], ...lines.slice(1).map(line => '  ' + line)].join('\n');
    }).join('\n');
    default: return blocks.map(manuscriptSource).join('\n');
  }
}
