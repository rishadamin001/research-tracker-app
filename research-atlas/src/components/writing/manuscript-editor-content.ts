import { Extension, Node, type JSONContent } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import type { Token } from 'marked';
import { manuscriptEmphasis, manuscriptInline } from '@/lib/manuscript-inline';

const citationNode = Node.create({
  name: 'atlasCitation',
  inline: true,
  group: 'inline',
  atom: true,
  marks: '',
  addAttributes() { return { number: { default: null } }; },
  renderHTML({ node }) {
    const n = Number(node.attrs.number);
    return ['button', { type: 'button', contenteditable: 'false', class: 'manuscript-citation',
      'data-citation-number': n, 'aria-haspopup': 'dialog', 'aria-label': 'Open citation [' + n + ']' }, '[' + n + ']'];
  },
  renderText({ node }) { return '[' + node.attrs.number + ']'; },
});

const sourceBullet = Extension.create({
  name: 'atlasSourceBullet',
  addGlobalAttributes() {
    return [
      { types: ['bulletList'], attributes: { atlasBullet: { default: '-', rendered: false } } },
      { types: ['bold', 'italic'], attributes: { atlasDelimiter: { default: null, rendered: false } } },
    ];
  },
});

export const manuscriptExtensions = [
  StarterKit.configure({ code: false, codeBlock: false, horizontalRule: false, gapcursor: false,
    link: false, strike: false, underline: false, trailingNode: false, dropcursor: false }),
  citationNode, sourceBullet,
];

type FormatMark = NonNullable<JSONContent['marks']>[number];
function text(value: string, marks: FormatMark[] = []): JSONContent[] {
  return value ? [{ type: 'text', text: value, marks }] : [];
}

function citationText(value: string, citations: ReadonlySet<number>, marks: FormatMark[] = []): JSONContent[] {
  if (!citations.size) return text(value, marks);
  const parts = value.split(/(?<!\\)(\[\d{1,3}\])/g);
  return parts.flatMap((piece, i) => {
    const number = Number(piece.slice(1, -1));
    return i % 2 && citations.has(number) && piece === '[' + number + ']'
      ? [{ type: 'atlasCitation', attrs: { number }, marks }] : text(piece, marks);
  });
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
  for (const line of source.split('\n')) {
    const marker = /^\s*(```+|~~~+)/.exec(line)?.[1];
    const literal = plain || Boolean(fence || marker);
    if (marker && !plain) fence = fence ? (marker[0] === fence[0] && marker.length >= fence.length ? '' : fence) : marker;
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
    if (node.type === 'atlasCitation') source += '[' + node.attrs?.number + ']';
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
