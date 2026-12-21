# Guided clarity and Focus tools

## Guided Explorer · 0.50.0

Home uses the existing mission recommendation and saved Journey and Idea Lab drafts. Additional paths expand in place. Help holds the glossary, tour and legal links. More holds personalization, creation and commands. Guided missions start with an exercise, with optional examples, tutor, larger progress map and appearance controls. Existing mission IDs, draft reads, reviews, achievement rules and XP stay in place.

Use Project actions on Home or in My projects to rename, open or delete by stable ID. A rename keeps an up-to-date mission draft on its current step. Deletion waits for pending saves and checks the on-disk revision. It writes a required manual snapshot and the updated workspace together in IndexedDB. Conflicts or failed snapshots stop the whole change. Deleting the selected project selects another project if possible. The final deletion returns Home.

Library metadata for unlinked papers stays on this device. Other projects, shared sources, bookmarks, downloaded backups and remote copies are independent. My projects → Local recovery snapshots restores a whole workspace, including older project versions. Export current work first. Snapshot limits apply. Temporary practice drafts and view filters are separate from project backups.

## Focus Toolbar and Reference Manager · 0.51.0

Focus Studio → Toolbar opens the two tools. The toolbar, Reference Manager and style data load separately from Home. The service worker caches their assets for offline use. Guided routing stays on Home for Focus-only links.

Reference Manager resolves Library and project papers through collectLibrary. A stable Library key links to field corrections and explicit clears. Those edits affect manager previews and exports only. Imported and manual records get independent identifiers. Collections retain links in selection order. DOI and PMID matches are flagged, as are possible book-edition and title, author and year matches. Review and opt in to any duplicates. Name strings without structured parts are displayed as supplied.

Records remain local. The first manager write uses workspace schema 9, guarding against older clients dropping records. Plain and encrypted full backups use format 6 when manager records are present. Older backups remain readable. Restoring copies keeps existing manager IDs on conflict. A single-project export omits workspace tools. Project deletion retains Library references and their manager links. Previous workspace recovery snapshots can replace all local data. Save a full backup first.

The explicit lookup sends one public ID to [Crossref](https://www.crossref.org/documentation/retrieve-metadata/rest-api/) or [Europe PMC](https://europepmc.org/RestfulWebService) for PubMed records. Atlas uses the public endpoints without keys or credentials. It permits one active lookup per provider, at most one start per second, with cancellation, 12 seconds, a 1 MB limit and a 20-entry memory cache for ten minutes. Respect [provider limits](https://www.crossref.org/documentation/retrieve-metadata/rest-api/access-and-authentication/) and retry delays. Metadata coverage and reuse rights vary. Consult the original source. ISBN entry is manual. No source text is transmitted by the paste or file parser. Import UTF-8 up to 1 MB and 2,000 records. Check unsupported fields in preview. Manager limits are 5,000 standalone records and 200 collections.

See [CSL sources, revisions and attribution](CSL-SOURCES.md) for the nine curated styles. The English locale and styles work offline after installation. Arbitrary style XML is unsupported. Numbering follows selection order subject to the style. First-note previews, author disambiguation and narrative wording depend on document context. Narrative output requires one supported author–date work without affixes. APA pairs require manual narrative wording. HTML clipboard output uses a small formatting allowlist with a plain fallback. Export an entire collection or the current selection. RIS and BibTeX interoperability depends on the receiving application's fields. Use a full backup to retain corrections and collections.
