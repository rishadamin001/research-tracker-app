export function locatorPage(locator: string) {
  const number = /(?:\bpages?\s+|\bpp?\.\s*|^\s*)([1-9]\d{0,5})(?=\b)/i.exec(locator)?.[1];
  return number ? Number(number) : undefined;
}
