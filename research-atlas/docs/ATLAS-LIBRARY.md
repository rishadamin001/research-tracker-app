# Atlas Library

The Library presents one searchable view over project references and papers kept after project deletion. It groups exact normalized DOI identities; when a usable DOI is absent, it uses the record identifier. Similar titles alone never combine records. An empty identifier does not combine otherwise unidentifiable records.

Each group shows its project relationships, available venue quartile with provenance, publisher mark, citations, date, reading access and author publication fee. Existing sorting rules apply to the displayed references. Search includes title, author, DOI, venue and tags; filters narrow by project or reading status. The UI mounts 20 groups per page.

One project copy supplies the displayed bibliography. If grouped copies contain different values, inspect them under **Organize this reference**. Use **Edit reference details** and choose the affected project to correct its title, authors, year, publication name or publisher. A publication name change clears venue identifiers, quartile and publishing-fee estimates so obsolete values do not follow the correction. A publication year change clears a previous full date. Save with the Writing Studio option selected to refresh linked bibliography records in that project while keeping their citation numbers. Source identifiers, DOIs, screening and evidence notes stay with their existing project records.

**Link reference** adds bibliographic metadata to another existing project. The destination starts unreviewed with empty project notes, extraction fields, screening events and evidence claims. The origin project title and link time are retained as local provenance. Existing target records are reused; identifier collisions with a different identity and full project libraries block the action.

Reading status and comma-separated tags explicitly apply across the currently linked copies. Notes, screening decisions and evidence interpretations remain project-specific. RIS/BibTeX export operates on the active project. Import can add references to the active project or directly to the Library.

The existing related-discovery control provides explicit earlier-reference and later-citation lookup. It sends only the needed OpenAlex identifiers after user action, keeps the 20-record limit and marks results as discovery suggestions. It does not convert related records into screened evidence automatically.

When a deleted project held the last linked copy of a paper, the Library keeps its bibliographic details and reading status. Project notes, screening decisions and evidence stay with the project. You can search and organize a paper with no project links, link it to a new project, or remove it from the Library. Workspace backups and local recovery snapshots include these separate Library records. A single-project backup includes the chosen project and its own references.

Use **Save to Library** on a search result or **Import into Library** to add references without a project. Open **PDF attachment** on a Library record to attach, open, download, replace or remove a local PDF up to 25 MB. Full-text evidence claims with a page number such as “Table 2, page 8” link to that PDF page. PDF files live in this browser and travel separately from workspace and project backups.

Automatic metadata reconciliation remains later work.

Unit fixtures cover normalized identities, title-only separation, link independence, collisions, limits, tag/status updates, filtering and rank ordering. The browser fixture covers link, reload, organization and project relationships. Actual completed verification is recorded in `TESTING.md`.
