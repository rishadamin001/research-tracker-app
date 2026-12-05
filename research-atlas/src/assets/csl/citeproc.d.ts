declare module 'citeproc' {
  interface CiteprocSystem {
    retrieveLocale(language: string): string;
    retrieveItem(id: string): Record<string, unknown>;
  }

  interface CiteprocEngine {
    setOutputFormat(format: 'text'): void;
    updateItems(ids: string[]): void;
    rebuildProcessorState(citations: { citationID: string; citationItems: { id: string; label?: 'page' | 'section'; locator?: string }[]; properties: { noteIndex: number } }[],
      mode: 'text', uncitedItemIDs: string[]): [string, number, string][];
    makeBibliography(): [{ entry_ids: string[][] }, string[]] | false;
  }

  const CSL: { Engine: new (system: CiteprocSystem, style: string, language: string) => CiteprocEngine };
  export default CSL;
}
