declare module 'citeproc' {
  interface CiteprocSystem {
    retrieveLocale(language: string): string;
    retrieveItem(id: string): Record<string, unknown>;
  }

  interface CiteprocEngine {
    setOutputFormat(format: 'text' | 'html'): void;
    updateItems(ids: string[]): void;
    rebuildProcessorState(citations: {
      citationID: string;
      citationItems: { id: string; label?: 'page' | 'section' | 'chapter'; locator?: string; prefix?: string; suffix?: string }[];
      properties: { noteIndex: number; mode?: 'composite' };
    }[], mode: 'text' | 'html', uncitedItemIDs: string[]): [string, number, string][];
    restoreProcessorState(empty: []): void;
    makeBibliography(): [{ entry_ids: string[][] }, string[]] | false;
  }

  const CSL: { Engine: new (system: CiteprocSystem, style: string, language: string) => CiteprocEngine };
  export default CSL;
}
