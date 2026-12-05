import { Fragment } from 'react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';
import { manuscriptEmphasis, manuscriptInline, manuscriptUnescape } from '@/lib/manuscript-inline';
import type { Token } from 'marked';

function renderInline(tokens: Token[]): React.ReactNode {
  return tokens.map((token, index) => {
    const emphasis = manuscriptEmphasis(token);
    if (!emphasis) return manuscriptUnescape(token.raw);
    const Tag = emphasis.type === 'strong' ? 'strong' : 'em';
    return <Tag key={index}>{renderInline(emphasis.tokens)}</Tag>;
  });
}

function inline(text: string) { return renderInline(manuscriptInline(text)); }
function cells(line: string) {
  return line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/).map(cell => cell.trim());
}

function renderBlock(block: string) {
  const lines = block.split('\n');
  const headers = cells(lines[0]);
  const delimiter = lines[1] ? cells(lines[1]) : [];
  if (headers.length > 1 && headers.length === delimiter.length && delimiter.every(cell => /^:?-{3,}:?$/.test(cell))) {
    return <div className="table-scroll"><table><thead><tr>{headers.map((cell, i) => <th key={i} scope="col">{inline(cell)}</th>)}</tr></thead>
      <tbody>{lines.slice(2).map((row, i) => <tr key={i}>{cells(row).map((cell, j) => <td key={j}>{inline(cell)}</td>)}</tr>)}</tbody></table></div>;
  }
  const rendered: React.ReactNode[] = [];
  const numbered = /^\d+\. /, bulleted = /^[-*+] /;
  const headings = ['h2', 'h3', 'h4', 'h5', 'h6', 'h6'] as const;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const heading = /^(#{1,6}) (.*)$/.exec(line);
    const list = numbered.test(line) ? numbered : bulleted.test(line) ? bulleted : undefined;
    if (list) {
      const start = index;
      while (list.test(lines[index + 1] ?? '')) index++;
      const items = lines.slice(start, index + 1).map((item, i) => <li key={i}>{inline(item.replace(list, ''))}</li>);
      rendered.push(list === numbered ? <ol key={start} start={Number.parseInt(line, 10)}>{items}</ol> : <ul key={start}>{items}</ul>);
    } else if (heading) {
      const Tag = headings[heading[1].length - 1];
      rendered.push(<Tag key={index}>{inline(heading[2])}</Tag>);
    } else if (line.startsWith('> ')) rendered.push(<blockquote key={index}>{inline(line.slice(2))}</blockquote>);
    else rendered.push(<p key={index}>{inline(line)}</p>);
  }
  return rendered;
}

export function ManuscriptPreview({ document, close }: { document: string; close: () => void }) {
  return <AtlasDialog title="Manuscript preview" sheet onClose={close}>
    <article className="manuscript-page">
      {document.split(/\n{2,}/).filter(Boolean).map((block, index) => <Fragment key={index}>{renderBlock(block)}</Fragment>)}
    </article>
  </AtlasDialog>;
}
