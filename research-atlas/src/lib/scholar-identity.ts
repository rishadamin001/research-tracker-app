type Entity = 'A' | 'I' | 'T' | 'W';

export function openAlexId(value: unknown, kind: Entity) {
  if (typeof value !== 'string') return undefined;
  const id = value.replace(/^https:\/\/openalex\.org\//, '');
  return new RegExp('^' + kind + '[1-9][0-9]{0,14}$').test(id) ? id : undefined;
}

export function rorId(value: unknown) {
  return typeof value === 'string' && /^https:\/\/ror\.org\/0[0-9a-hj-km-np-tv-z]{6}[0-9]{2}$/.test(value) ? value : undefined;
}

export function orcidUrl(value: unknown) {
  if (typeof value !== 'string') return undefined;
  const match = /^(?:https:\/\/orcid\.org\/)?(\d{4}-\d{4}-\d{4}-\d{3}[\dX])$/.exec(value);
  if (!match) return undefined;
  const digits = match[1].replaceAll('-', '');
  const check = (12 - [...digits.slice(0, -1)].reduce((total, digit) => (total + Number(digit)) * 2, 0) % 11) % 11;
  return digits.at(-1) === (check === 10 ? 'X' : String(check)) ? 'https://orcid.org/' + match[1] : undefined;
}
