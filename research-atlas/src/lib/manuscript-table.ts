export type TableAlignment = 'left' | 'center' | 'right' | null;

function cells(line: string) {
  return line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/).map(cell => cell.trim());
}

export function manuscriptTableAt(lines: readonly string[], start: number) {
  const header = cells(lines[start] ?? '');
  const rule = cells(lines[start + 1] ?? '');
  const delimited = /^\s*\|.*\|\s*$/.test(lines[start] ?? '');
  if ((!delimited && header.length < 2) || header.length !== rule.length || rule.some(cell => !/^:?-{3,}:?$/.test(cell))) return;
  const alignment = rule.map<TableAlignment>(cell => cell.startsWith(':')
    ? cell.endsWith(':') ? 'center' : 'left'
    : cell.endsWith(':') ? 'right' : null);
  const rows = [header];
  let end = start + 2;
  for (; end < lines.length; end++) {
    const row = cells(lines[end]);
    if (row.length !== header.length || /^\s*#{1,6} /.test(lines[end]) || (header.length === 1 && !/^\s*\|.*\|\s*$/.test(lines[end]))) break;
    rows.push(row);
  }
  return { rows, alignment, end, raw: lines.slice(start, end).join('\n') };
}

export function formatManuscriptTable(rows: readonly string[][], alignment: readonly TableAlignment[]) {
  if (!rows.length) return '';
  const row = (parts: readonly string[]) => '| ' + parts.join(' | ') + ' |';
  const separators = rows[0].map((_, column) => {
    const align = alignment[column];
    return align === 'center' ? ':---:' : align === 'right' ? '---:' : align === 'left' ? ':---' : '---';
  });
  return [row(rows[0]), row(separators), ...rows.slice(1).map(row)].join('\n');
}
