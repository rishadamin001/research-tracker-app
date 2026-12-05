import { Fragment } from 'react';
import { AtlasDialog } from '@/components/shared/AtlasDialog';

function inline(text: string) {
  return text.split(/((?<!\\)\*\*[^*\n]+\*\*|(?<!\\)\*[^*\n]+\*)/g).map((part, index) =>
    index % 2 === 0 ? part.replace(/\\([\\*_[\]<>])/g, '$1') :
      part.startsWith('**') ? <strong key={index}>{part.slice(2, -2)}</strong> : <em key={index}>{part.slice(1, -1)}</em>);
}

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
  if (lines.every(line => /^[-*+]\s/.test(line))) return <ul>{lines.map((line, index) => <li key={index}>{inline(line.slice(2))}</li>)}</ul>;
  if (lines.every(line => /^\d+\.\s/.test(line))) return <ol start={Number.parseInt(lines[0], 10)}>{lines.map((line, index) => <li key={index}>{inline(line.replace(/^\d+\.\s/, ''))}</li>)}</ol>;
  return lines.map((line, index) => {
    if (line.startsWith('# ')) return <h2 key={index}>{inline(line.slice(2))}</h2>;
    if (line.startsWith('## ')) return <h3 key={index}>{inline(line.slice(3))}</h3>;
    if (line.startsWith('### ')) return <h4 key={index}>{inline(line.slice(4))}</h4>;
    if (line.startsWith('> ')) return <blockquote key={index}>{inline(line.slice(2))}</blockquote>;
    return <p key={index}>{inline(line)}</p>;
  });
}

export function ManuscriptPreview({ document, close }: { document: string; close: () => void }) {
  return <AtlasDialog title="Manuscript preview" sheet onClose={close}>
    <article className="manuscript-page">
      {document.split(/\n{2,}/).filter(Boolean).map((block, index) => <Fragment key={index}>{renderBlock(block)}</Fragment>)}
    </article>
  </AtlasDialog>;
}
