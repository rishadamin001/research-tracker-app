import CSL from 'citeproc';
import sources from '../assets/csl/sources.json';
import additional from '../assets/csl/reference-styles.json';
import { toCslItem } from './manager-exchange';
import { referenceSchema, type Reference } from './reference-manager';

const { locale, ...shared } = sources;
const styles = { ...shared, ...additional };
const english = locale.join('\n');

export const referenceStyles = [
  { id: 'apa', name: 'APA 7', description: 'Author and year in parentheses, with an alphabetical reference list.' },
  { id: 'mla', name: 'MLA 9', description: 'Author and page in parentheses. Add a page when citing a passage.' },
  { id: 'chicago-author-date', name: 'Chicago Author-Date (18th)', description: 'Author and year without a comma between them.' },
  { id: 'chicago-notes', name: 'Chicago Notes and Bibliography (18th)', description: 'A first note and a separate bibliography entry.' },
  { id: 'vancouver', name: 'Vancouver (NLM citation-sequence)', description: 'Numbers in parentheses, assigned in citation order.' },
  { id: 'ieee', name: 'IEEE', description: 'Numbers in square brackets, assigned in citation order.' },
  { id: 'harvard', name: 'Harvard (Cite Them Right, 12th)', description: 'Author and year using the Cite Them Right variant.' },
  { id: 'ama', name: 'AMA 11', description: 'Superscript numbers in rich text with a numbered reference list.' },
  { id: 'acs', name: 'ACS Guide (2026)', description: 'Superscript numbers in rich text with a chemistry reference list.' },
] satisfies { id: keyof typeof styles; name: string; description: string }[];

export type ReferenceOptions = Record<string, {
  locator?: string;
  label?: 'page' | 'chapter' | 'section';
  prefix?: string;
  suffix?: string;
}>;

export function canFormatNarrative(styleId: string, items: readonly Reference[], options: ReferenceOptions = {}) {
  if (items.length !== 1 || !items[0].authors.length) return false;
  const { id, authors } = items[0];
  if (Object.hasOwn(options, id) && (options[id].prefix?.trim() || options[id].suffix?.trim())) return false;
  // Composite mode repeats affixes and uses a parenthetical ampersand for an APA author pair.
  return (styleId === 'apa' && authors.length !== 2) || styleId === 'harvard' || styleId === 'chicago-author-date';
}

function createProcessor(id: keyof typeof styles) {
  const records = new Map<string, Record<string, unknown>>();
  const engine = new CSL.Engine({
    retrieveLocale: () => english,
    retrieveItem: key => {
      const item = records.get(key);
      if (!item) throw Error('Could not match a reference to this citation.');
      return item;
    },
  }, styles[id].join('\n'), 'en-US');
  return { records, engine };
}

// Compiling the larger Chicago styles takes time. Keep only the compiled styles between previews.
const processors = new Map<string, ReturnType<typeof createProcessor>>();

// Flatten citeproc's layout wrappers. Only these exact, attribute-free formatting tags
// can enter a clipboard fragment. URLs, titles and affixes remain inert text.
function inlineHtml(output: string) {
  return output
    .replaceAll('<div class="csl-right-inline">', ' ')
    .replace(/<div class="csl-(?:entry|left-margin|block|indent)">|<\/div>|<span style="[^"]*">|<\/span>/g, '')
    .trim()
    .replace(/<\/?(?:i|em|b|sup|sub)>|[<>]|&(?!#(?:38|60|62);)/g, token => {
      if (token === '<') return '&lt;';
      if (token === '>') return '&gt;';
      if (token === '&') return '&amp;';
      return token;
    });
}

export function formatReferences(
  styleId: string,
  items: readonly Reference[],
  options: ReferenceOptions = {},
  mode: 'parenthetical' | 'narrative' = 'parenthetical',
) {
  const style = referenceStyles.find(entry => entry.id === styleId);
  if (!style) throw Error('Choose an available citation style.');
  if (!items.length) return { citation: '', bibliography: '', citationHtml: '', bibliographyHtml: '' };
  if (new Set(items.map(item => item.id)).size !== items.length) throw Error('Select each reference only once.');
  if (mode === 'narrative' && !canFormatNarrative(styleId, items, options)) {
    throw Error('A narrative preview is unavailable for these references or options.');
  }

  const processor = processors.get(style.id) ?? createProcessor(style.id);
  const { records, engine } = processor;
  try {
    const cluster = items.map((item, index) => {
      // Keep user-provided IDs out of citeproc's internal dictionaries.
      const id = 'reference-' + index;
      records.set(id, toCslItem(referenceSchema.parse({ ...item, id })));
      const option = Object.hasOwn(options, item.id) ? options[item.id] : undefined;
      if (option && [option.prefix, option.suffix, option.locator].some(value => value && value.length > 500)) {
        throw Error('Keep each locator, prefix and suffix within 500 characters.');
      }
      const locator = option?.locator?.trim();
      return {
        id,
        ...(locator && { locator, label: option?.label ?? 'page' }),
        prefix: option?.prefix?.trim() || undefined,
        suffix: option?.suffix?.trim() || undefined,
      };
    });

    function render(format: 'html' | 'text') {
      engine.setOutputFormat(format);
      const [result] = engine.rebuildProcessorState([{
        citationID: 'preview',
        citationItems: cluster.map(item => ({ ...item })),
        properties: {
          noteIndex: styleId === 'chicago-notes' ? 1 : 0,
          mode: mode === 'narrative' ? 'composite' : undefined,
        },
      }], format, []);
      const bibliography = engine.makeBibliography();
      if (!result?.[2] || result[2].includes('[NO_PRINTED_FORM]') || !bibliography || bibliography[1].length !== items.length) {
        throw Error('Could not format every reference. Review the selected source details.');
      }
      // In citeproc 2.4.63 this clears the full registry, including disambiguation and note history.
      engine.restoreProcessorState([]);
      return { citation: result[2].trim(), entries: bibliography[1].map(entry => entry.trim()) };
    }

    const plain = render('text');
    const rich = render('html');
    processors.set(style.id, processor);
    return {
      citation: plain.citation,
      bibliography: plain.entries.join('\n\n'),
      citationHtml: inlineHtml(rich.citation),
      bibliographyHtml: rich.entries.map(entry => '<p>' + inlineHtml(entry) + '</p>').join('\n'),
    };
  } catch (error) {
    processors.delete(style.id);
    throw error;
  } finally {
    records.clear();
  }
}
