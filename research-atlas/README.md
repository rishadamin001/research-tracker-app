# Research Atlas

A browser-local research workspace for students and early-career researchers. A project roadmap connects research planning, literature, study records, writing, and publication checks. Short examples and guidance appear beside each activity.

The [0.29.1 release](DEVELOPMENT-STATUS.md) includes Guided Explorer for step-by-step help and Focus Studio for direct access to work in progress. Both use the same local projects. Home resumes a manuscript or a research task. Discover searches publications, Atlas Library groups references across projects, and the Reader opens local PDFs.

## Workspace tools

- **Home** shows daily objectives for the active project, recent activity and upcoming project and conference dates. Home displays the current day and keeps the latest 365 objective entries per project.
- **Focus Studio** offers **Customize workspace** on Home. Pin commands, toggle activity and deadlines, and save up to ten named layouts. Press Ctrl or Command + K to load a layout.
- **Discover** accepts required terms in the advanced builder. Add alternatives, an exact phrase or an exclusion to filter retrieved titles and abstracts locally. The provider sees the required terms. The filters apply to each retrieved page, so missing abstracts may hide relevant matches. Save up to 15 completed searches per project on this device. Enabling alerts for up to three searches sends their terms to the chosen providers on opening Discover. Alerts compare the first page against previously saved IDs. Save again to update the baseline.
- **Library** uses a Favorite tag with a Favorites smart collection. Batch correction updates journal or year across all project copies of selected references on the displayed page. Check citation snapshots separately.
- **Reader** supports highlights and annotations in Page text, up to 30,000 extracted characters per page. Split reading places text beside the PDF when space allows. Highlights are local to this browser, reference, PDF fingerprint and page. Remove them before deleting the attachment if you want to erase them. Scans need embedded text.
- **Evidence Desk** shows a synthesis matrix under Screen and Extract. Select two studies to record a disagreement, then mark it resolved when reviewed.
- **Manuscript Studio** supports a nested heading level with Word export, editable plain-text equations and captions, and section comments. Comments stay out of manuscript exports.
- **Academy** includes four practice paths with Bangla explanations. **Conferences** compares user-entered registration quotes within each currency and keeps submission checklists. Desktop reminders require permission and run while the conference screen is open. Use calendar export for reminders after closing the app.
- **Publish** connects Journal Match and the shortlist to the submission timeline. Track status updates and use Reviewer replies in the project planner.
- **Online storage** in the optional full-stack build supports manual two-way project sync. On the second device, restore the online project once. Use **Save local edits online** to publish changes and **Check updates** on the other device to review and apply a newer revision. If both changed, restore the online revision separately and reconcile the copies before saving. This needs the same account and backend on both devices. Public Pages profile sign-in alone does not sync projects.

Project backups include daily objectives, contradictions, section comments and submission updates. Focus layouts, saved search alerts, PDF highlights and conference preferences stay on the device. Anyone using that browser profile may have access to local data.

## Manuscript versions in this checkout

Open **Manuscript Studio → Manuscript versions** or **Project history → Manuscript versions**. Name a draft and choose **Save version**. Each project holds up to five versions. To free a slot, remove a version and confirm. Autosave still saves ordinary edits independently.

Select a version to compare section headings and text with the current draft. Highlighting spans the first through last difference in each section. **Restore as new project** copies the saved manuscript, outline, setup, citations and evidence links alongside current project data. Review references if your Library changed since saving. The original keeps its draft and version history. The new project starts without named versions and needs a free project slot.

Versions travel with project backups and online copies. They can contain earlier private text and increase backup size. Keep an external backup before clearing browser data. See [recovery tests](docs/MANUSCRIPT-RECOVERY.md).

## Run

The optional full-stack build supports private online project copies. Start both services with the [Windows development guide](docs/LOCAL-DEVELOPMENT.md). [Google sign-in setup](docs/GOOGLE-AUTH-SETUP.md) and [project backup and restore](docs/CLOUD-PROJECT-STORAGE.md) cover the owner setup and user workflow.

Open [Research Atlas on GitHub Pages](https://rishadamin001.github.io/research-tracker-app/). To install it, open **Preferences → Install app** in a supported browser. On iPhone or iPad, use Safari’s **Share → Add to Home Screen**.

For local development, use Node.js 24. Run `npm ci` and `npm run dev`, then open http://127.0.0.1:5174. For the production build, run `npm run build` and `npm run preview`, then open http://127.0.0.1:4173.

## Workflow

- Start from one of three homepage intentions: new to research, already have a topic/question, or need papers. The short guided path leads into a minimal project form. Create a project with your field, experience, and goal. Shortlist topics and document a question and objectives.
- Search OpenAlex, Europe PMC or Crossref, save each source once, then inspect, screen and record findings in the connected Evidence Desk. Review possible duplicates side by side and explore bounded OpenAlex citation/reference suggestions beyond the saved-library citation view.
- Choose an optional research pathway, plan methods and ethics, and record data management and analysis. Build section drafts in Writing Studio with deliberate citations and located evidence links; export Markdown, DOCX or cited references for further editing.
- Shortlist journals, document checks and fees, and look up DOI metadata and open-access locations. Task status records progress through the workspace.
- Download backups from My projects. Import restores separate copies. Portable backup versions 1–4 are supported. Exports use version 4 with independent Library references and version 3 otherwise. Use the current build to restore named versions. Reload older tabs before continuing. See [backup and migration](docs/BACKUP-MIGRATION.md).

See [Workflow specification](WORKFLOW.md), [Architecture](ARCHITECTURE.md), and [Deployment](DEPLOYMENT.md). Search uses public [OpenAlex](https://help.openalex.org/api/authentication/), [Europe PMC](https://europepmc.org/RestfulWebService) and [Crossref](https://www.crossref.org/documentation/retrieve-metadata/rest-api/) metadata. No paid subscription, personal API key or billing account is required by this app.

See the [PDF audit implementation status](docs/PDF-AUDIT-STATUS.md) and [earlier blueprint status](docs/REQUIREMENT_STATUS.md) for completed and deferred blueprint items. Use **Privacy & data** to see what is shared with providers and manage local backups.

## Research planner, conferences, and literature search

- **Paper search** works before you create a project. Choose broad OpenAlex coverage, biomedical/life-science Europe PMC, or Crossref journal articles. Compare retrieved results by journal quartile, provider relevance, citations, publication date, reading price or estimated open-access publishing fee. Load additional pages manually up to 100 records per search; export query history or refresh a matching search to compare discovered IDs. Google Scholar, PubMed, ResearchGate and Semantic Scholar links open the query on those sites; they do not import results. Prices without a source stay unavailable. [Search limits and history](docs/SEARCH-CONTINUATION.md) · [How prices are sourced](docs/PUBLICATION-COSTS.md)
- **Learn** introduces the journey from idea through peer review with short visual lessons and the Research Planner. Under project **Overview → My plan**, set a deadline, work backward, record a budget and venue requirements, draft a submission pack, and export point-by-point reviewer replies. **Publish** groups venue, conference and submission tools.
- **Conference planner** separates events held in Bangladesh from events abroad. Browse organizer-checked listings, save or enter events, and choose an event date or deadline for Google Calendar or a standard `.ics` export. The upcoming view follows the device date. Organizer links and source check dates show when to recheck a listing. Exported calendar events are copies. Date changes at the source require updating the calendar entry.
- **Explore disciplines** launches a literature search from a discipline or topic in one click.
- **Literature discovery** defaults to provider relevance unless you saved another sort. Quartile ordering (Q1 to Q4, then unavailable) remains available, with citation count as the tie-breaker. The Library retains its own sort preference. Cards show the publication, publisher, and the subject and edition of each matched [POSI journal quartile](docs/JOURNAL-QUARTILES.md). Citation count and venue rank describe different things. You can also sort by field-adjusted citations, citation count, or publication date.
- **Methods and data planning** ask about evidence, measurement, causal intent, ethics and resources before offering conditional approaches. Unresolved essentials produce no design suggestion. A structured 13-part DMP exports with original planning notes. [Scope and sources](docs/STUDY-PLANNING.md)
- **Question and guidance** keep autosaved drafts separate from committed wording. Only **Save question revision** creates a version. Changing mode, navigating away or finding papers retains the draft. Quantitative, qualitative, mixed-methods and literature pathways change prompts without clearing earlier answers. [Guidance behavior](docs/GUIDANCE-WORKSPACE.md)
- **Evidence and writing** connect source inspection, reasoned screening, located findings and section drafts. The Overview completeness review suggests what to revisit without scoring scientific quality. Research Passport exports explain the recorded trail; project backups remain the recovery format. [Evidence Desk and Passport](docs/EVIDENCE-DESK.md) · [Writing Studio](docs/WRITING-STUDIO.md)
- **Privacy, Terms and Support** are public routes without project creation. Backup import previews show origin and record counts; existing projects remain in place. [Moving work safely](docs/BACKUP-MIGRATION.md)
- **Preferences** remember light, dark or device theme, comfortable or compact layout, motion, and the roadmap’s unfinished-task filter. Project backups include display preferences for reference; import preserves the current display settings. Literature sort, saved conference entries and standalone search history remain separate browser records.

## Verify

Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, and `npm run test:e2e`. For configured browser tests, install the required engines with `npx playwright install`. Actual engine/device coverage and release results belong in [Testing](TESTING.md).


## UI and interaction guidelines

- Evolve features in roadmap order and reuse the existing components, tokens and shared project, document, evidence, account and storage systems. Keep research workspaces calm, compact and document-centered.
- Keep academic navy (`#182F46`) and jade (`#367C72`) at the center. Consider indigo (`#5B46D6`), cloud white (`#F9F8FD`), lavender (`#EDE9FC`), deep ink (`#25233D`), mint (`#A9DFCF`), peach (`#F8D2B9`) and sky blue (`#DCE6FC`) selectively for Guided Explorer, Atlas Journey, Academy and personalized learning. Keep the current type stack unless an alternative earns its loading cost.
- Guided Explorer should teach through short contextual choices, optional tutorials and practical milestones based on actual project activity. Focus Studio should give experienced researchers direct access to advanced tools and efficient navigation.
- Reveal advanced options as needed. Use clear next actions, useful empty states, concise help and purposeful visuals. Prefer inline controls where they fit and use accessible dialogs for focused tasks. Keep tutorials optional and progress grounded in recorded work.
- Preserve responsive layouts, keyboard and screen-reader access, focus restoration and reduced-motion settings. Verify actual workflows. Avoid scope-wide redesigns, duplicate prototypes, mandatory tutorials and examination-style mechanics.
