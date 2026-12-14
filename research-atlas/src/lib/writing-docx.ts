// Minimal Office Open XML package. It stores UTF-8 text locally; no document or
// research records are uploaded to a conversion service.
import type { Token, Tokens } from 'marked';
import { manuscriptEmphasis, manuscriptInline, manuscriptUnescape } from './manuscript-inline';
import { manuscriptTableAt, type TableAlignment } from './manuscript-table';

const encoder = new TextEncoder();
function xml(value: string) {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}
const crcTable = Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value >>> 0;
});
function crc32(bytes: Uint8Array) {
  let value = 0xffffffff;
  for (const byte of bytes) value = crcTable[(value ^ byte) & 0xff] ^ (value >>> 8);
  return (value ^ 0xffffffff) >>> 0;
}
function concatenate(parts: Uint8Array[]) {
  const bytes = new Uint8Array(parts.reduce((size, part) => size + part.length, 0));
  let offset = 0;
  for (const part of parts) { bytes.set(part, offset); offset += part.length; }
  return bytes;
}
function storedZip(files: { name: string; text: string }[]) {
  const local: Uint8Array[] = [], central: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name), content = encoder.encode(file.text), crc = crc32(content);
    const header = new Uint8Array(30 + name.length), view = new DataView(header.buffer);
    view.setUint32(0, 0x04034b50, true); view.setUint16(4, 20, true); view.setUint16(6, 0x800, true);
    view.setUint16(12, 0x21, true); view.setUint32(14, crc, true); view.setUint32(18, content.length, true);
    view.setUint32(22, content.length, true); view.setUint16(26, name.length, true); header.set(name, 30);
    const directory = new Uint8Array(46 + name.length), dir = new DataView(directory.buffer);
    dir.setUint32(0, 0x02014b50, true); dir.setUint16(4, 20, true); dir.setUint16(6, 20, true); dir.setUint16(8, 0x800, true);
    dir.setUint16(14, 0x21, true); dir.setUint32(16, crc, true); dir.setUint32(20, content.length, true); dir.setUint32(24, content.length, true);
    dir.setUint16(28, name.length, true); dir.setUint32(42, offset, true); directory.set(name, 46);
    local.push(header, content); central.push(directory); offset += header.length + content.length;
  }
  const directory = concatenate(central), end = new Uint8Array(22), view = new DataView(end.buffer);
  view.setUint32(0, 0x06054b50, true); view.setUint16(8, files.length, true); view.setUint16(10, files.length, true);
  view.setUint32(12, directory.length, true); view.setUint32(16, offset, true);
  return concatenate([...local, directory, end]);
}

function runs(text: string) {
  const parts: { value: string; style: string }[] = [];
  function collect(tokens: Token[], bold = false, italic = false) {
    for (const token of tokens) {
      const emphasis = manuscriptEmphasis(token);
      if (emphasis) {
        collect(emphasis.tokens, bold || emphasis.type === 'strong', italic || emphasis.type === 'em');
        continue;
      }
      const code = token.type === 'codespan';
      const value = code ? (token as Tokens.Codespan).text : manuscriptUnescape(token.raw);
      const style = (code ? '<w:rFonts w:ascii="Courier New" w:hAnsi="Courier New"/>' : '') +
        (bold ? '<w:b/>' : '') + (italic ? '<w:i/>' : '');
      const previous = parts.at(-1);
      if (previous?.style === style) previous.value += value;
      else parts.push({ value, style });
    }
  }
  collect(manuscriptInline(text));
  return parts.map(({ value, style }) =>
    '<w:r>' + (style ? '<w:rPr>' + style + '</w:rPr>' : '') + '<w:t xml:space="preserve">' + xml(value) + '</w:t></w:r>').join('');
}

function paragraph(text: string, style = 'Normal', quote = false, alignment?: TableAlignment) {
  const align = alignment ? '<w:jc w:val="' + alignment + '"/>' : '';
  return '<w:p><w:pPr><w:pStyle w:val="' + style + '"/>' + (quote ? '<w:ind w:left="360"/>' : '') +
    align + '</w:pPr>' + runs(text) + '</w:p>';
}

function table(rows: string[][], alignment: TableAlignment[]) {
  const columns = rows[0].length;
  return `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(side => `<w:${side} w:val="single" w:sz="4"/>`).join('')}</w:tblBorders></w:tblPr><w:tblGrid>${rows[0].map(() => `<w:gridCol w:w="${Math.floor(9360 / columns)}"/>`).join('')}</w:tblGrid>${rows.map((row, index) =>
    `<w:tr>${index === 0 ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${row.map((cell, column) => `<w:tc>${paragraph(cell, undefined, false, alignment[column])}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>`;
}

export function manuscriptDocx(title: string, markdown: string): Uint8Array {
  const lines = markdown.split(/\r?\n/);
  const blocks: string[] = [];
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const grid = manuscriptTableAt(lines, index);
    if (grid) {
      blocks.push(table(grid.rows, grid.alignment));
      index = grid.end - 1;
      continue;
    }
    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    const style = heading ? ['Title', 'Heading1', 'Heading2', 'Heading3', 'Heading4', 'Heading5'][heading[1].length - 1] : 'Normal';
    const quote = line.startsWith('> ');
    blocks.push(paragraph(heading ? heading[2] : quote ? line.slice(2) : line.replace(/^\s*[-*+]\s+/, '• '), style, quote));
  }
  const paragraphs = blocks.join('');
  const declaration = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  return storedZip([
    { name: '[Content_Types].xml', text: `${declaration}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>` },
    { name: '_rels/.rels', text: `${declaration}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>` },
    { name: 'word/document.xml', text: `${declaration}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>` },
    { name: 'word/_rels/document.xml.rels', text: `${declaration}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: 'word/styles.xml', text: `${declaration}<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:rPr><w:b/><w:sz w:val="40"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="30"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="25"/></w:rPr></w:style>${[3,4,5].map(n => `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Heading2"/><w:pPr><w:outlineLvl w:val="${n-1}"/></w:pPr></w:style>`).join('')}</w:styles>` },
    { name: 'docProps/core.xml', text: `${declaration}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(title)}</dc:title><dc:creator>Research Atlas</dc:creator></cp:coreProperties>` },
  ]);
}
