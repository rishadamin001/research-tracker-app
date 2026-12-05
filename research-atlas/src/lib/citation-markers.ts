export type CitationPart = { number: number; label?: 'page' | 'section'; locator?: string };
export const draftCitationPattern = () => /(?<!\\)\[(\d{1,3}(?:, (?:p\.|§) [^;\]\r\n|]{1,100})?(?:; \d{1,3}(?:, (?:p\.|§) [^;\]\r\n|]{1,100})?){0,11})\]/g;

export function readDraftCitation(marker: string): CitationPart[] {
  const match = draftCitationPattern().exec(marker);
  if (!match || match[0] !== marker) return [];
  return match[1].split('; ').map(part => {
    const [, number, label, locator] = /^(\d+)(?:, (p\.|§) (.*))?$/.exec(part)!;
    return { number: Number(number), ...(locator ? { label: label === '§' ? 'section' : 'page', locator } : {}) };
  });
}

export function draftCitationNumbers(body: string) {
  return new Set([...body.matchAll(draftCitationPattern())].flatMap(match => readDraftCitation(match[0]).map(part => part.number)));
}

export function formatDraftCitation(parts: readonly CitationPart[]) {
  if (!parts.length || parts.length > 12) throw Error('Choose between one and twelve sources.');
  return '[' + parts.map(({ number, label, locator }) => {
    if (!locator?.trim()) return String(number);
    const text = locator.trim();
    if (text.length > 100 || /[;\[\]\r\n|]/.test(text)) throw Error('Use a page number or section name without brackets, semicolons or table separators.');
    return number + (label === 'section' ? ', § ' : ', p. ') + text;
  }).join('; ') + ']';
}
