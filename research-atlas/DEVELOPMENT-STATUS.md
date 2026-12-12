# Research Atlas development status

## 0.27.0 Conference Intelligence

- A daily 04:23 UTC workflow and manual dispatch collect EGU iCalendar, AEA schedules, SUST Event JSON-LD, Green University and Daffodil announcements. Only official public metadata is collected. The browser loads a packaged catalogue and the validated data-only update when Conference Finder opens. Source failures retain prior records and show refresh status.
- Initial import: 36 dated events (18 additional distinct editions), plus one undated Daffodil edition with conflicting dates. Five sources checked locally. Announced dates span 2026–2030. EGU third-party listings are labeled separately. Coverage is strongest in geosciences, economics and engineering; restricted or unstable sources including CUET, IIUC and MIST have no live adapter.
- List, searchable publication and deadline filters, calendar, timeline, tracker, local opt-in project matches and terminology use the existing conference workspace. CHI has separate ACM paper and poster routes and historical DBLP evidence. IDAA's IEEE Xplore route requires approval. These are manually reviewed relationships; Scopus and Web of Science edition coverage is unverified.
- Verification: source failure and shrinkage tests, catalogue validation, desktop/mobile interactions and the mandatory GitHub release workflow. Confirm public build and data freshness after deployment. Next manuscript checkpoint is nested academic structures with round-trip fixtures.

## 0.26.0 Atlas Companion foundation

- Manuscript preview and exports share one bibliography/export panel. The private evidence appendix is opt-in. Existing citations, locators, reference exchange and backup contents are retained.
- My Research derives context and milestones from the active project. Recommendations use the existing workflow rules and refresh as work changes. Setting an action aside lasts until its condition changes or the page reloads. Resume links open existing records and tools.
- Guided Explorer offers one applied Academy activity that carries its project context into Discover. Search stays explicit. Completion comes from a new reference saved in that project and uses its existing lesson record. Focus Studio and reduced guidance keep direct access to research tools.
- [PR #37](https://github.com/rishadamin001/research-tracker-app/pull/37) merged as `72b0e373f4ed3638f75bf72edf6a0e1c36e6e9fd` after the [required gate](https://github.com/rishadamin001/research-tracker-app/actions/runs/48900451538) passed 492 browser cases, 153 frontend tests, 10 backend tests and four account fixtures. The independent provider check passed. Local production desktop and mobile checks passed the applied search, project separation, Focus Studio and offline reload.
- [Pages verification and deployment](https://github.com/rishadamin001/research-tracker-app/actions/runs/48902840357) passed and the public build reports version 0.26.0 and the exact merged SHA above. The [post-merge live provider check](https://github.com/rishadamin001/research-tracker-app/actions/runs/48902840339) passed.
- Fresh public desktop and mobile emulation verified Academy search with controlled provider records, saved-paper progression, project separation, Focus Studio, offline reload, and manuscript citation and export privacy. Eight public screenshots with synthetic data are in `outputs/atlas-0.26.0-companion-screenshots.zip` in the shared workspace. Recommendation postponement and in-progress activity navigation state last until reload. Resume opens existing records or workspaces.
- Next manuscript checkpoint: nested academic structures with round-trip preservation, then the research workspace round-trip and restored editor selection. Extend Academy to screening, evidence capture and citation. Add an isolated Playground after those foundations are stable. Resume Reader with exact-PDF highlights and evidence anchoring, then build Atlas Universe on real citation relationships. Preserve Data Lab and the broader roadmap.

## 0.25.0 continuous manuscript canvas

- First professional-workspace increment. WritingStudio composes the existing bounded Tiptap section editors into one editable canvas. Focus mode hides other sections without replacing the current editor or copying manuscript data. Each section keeps its own transaction history, identity and citation/evidence target. Selection and undo across section boundaries remain unsupported.
- Formatting and guidance follow the active section. The status bar includes active-section and manuscript counts, including earlier freeform prose. Search is part of the outline. Empty legacy panels are suppressed. No storage migration or new dependencies.
- Release regression: edit two sections, switch views, continue typing and reopen the saved manuscript on desktop and mobile. Existing export and tutorial workflows also exercise the new canvas.
- PR [#36](https://github.com/rishadamin001/research-tracker-app/pull/36) head `23dd63a`. The account fixture exposed layout movement on editor blur that could cancel an evidence insertion click; removing the focus-dependent height fixed the reproduced desktop case.
- [Release gate](https://github.com/rishadamin001/research-tracker-app/actions/runs/48886170611) passed 488 browser cases, 152 frontend tests, 10 backend tests and four account fixtures. [Pages](https://github.com/rishadamin001/research-tracker-app/actions/runs/48888952750) deployed `dda495807a07a5713de280a9c875386acdde8fb0`. The independent [provider check](https://github.com/rishadamin001/research-tracker-app/actions/runs/48888952687) passed.
- Four fresh public desktop/mobile workflows passed, including build identity, continuous editing and focus mode, reload, table editing, citations, Word export and offline edits. Provider recovery in the public manuscript workflow used controlled responses. Public screenshots are in the shared workspace at `outputs/atlas-0.25.0-manuscript-screenshots.zip`.
- Next: consolidate bibliography/export controls and make the private evidence appendix an explicit export choice. Then implement nested academic structures, research round-trip with restored selection, and exact-PDF highlights before progressing through the remaining agreed milestones.

## 0.24.0 guided manuscript follow-up

- Continued from 0.23.1. Reused Home, My Research, Command Center, the existing conditional Writing Journey, Tiptap, and provider recovery.
- Initial setup reuses recorded discipline and research stage. Users can choose saved papers, evidence, and notebook notes to review in Writing Mentor. The choices persist with the setup and backups. Outline application leaves draft prose and citations in place.
- Find relevant examples stages editable keywords for the chosen writing objective. Search cards distinguish abstracts and show matching metadata terms. The existing preview, save, citation, and alternate-provider actions remain available.
- Twenty-one focused unit checks and four desktop/mobile production workflows passed. The browser tests cover a new project from Home, journey and outline, provider recovery, preview, Word export, and mode switching on a saved manuscript.
- [PR #35](https://github.com/rishadamin001/research-tracker-app/pull/35) passed and [Pages run 48840293075](https://github.com/rishadamin001/research-tracker-app/actions/runs/48840293075) verified and deployed `97affdb56fed366161f884baf54f4edb592379be`. The gate passed 484 browser cases, 152 frontend tests, 10 backend tests and four account fixtures.
- Four fresh desktop and mobile browser cases passed on the public build with controlled provider results, and the [independent live provider check](https://github.com/rishadamin001/research-tracker-app/actions/runs/48840292924) passed. Screenshots of both workflows are in `outputs/atlas-0.24.0-guided-manuscript-screenshots.zip` in the shared workspace.
- Resume the Atlas Reader highlight milestone after this release. See the page-relative selection and exact-PDF anchoring checkpoint below.

## 0.23.1 cold Home stylesheet fix

- Moved the Manuscript Studio Home card grid, spacing, icon, and light/dark styles into the eager editorial stylesheet. The shared writing-journey icon rule still has a single definition. The three starting paths and existing manuscript entry remain intact.
- The new computed-style check reproduced the regression against a production 0.23.0 build. It covers cold Home, an existing project, Studio navigation, and a cache-bypassed reload in both themes.
- Eight focused production checks passed across desktop, mobile emulation, Firefox, and WebKit. Typecheck, lint, production build and Pages artifact checks passed. Cold Home still requests no manuscript bundles.
- [PR #34](https://github.com/rishadamin001/research-tracker-app/pull/34) passed and [Pages run 48531881884](https://github.com/rishadamin001/research-tracker-app/actions/runs/48531881884) verified and deployed `08a67d74c94e6500f5db96dfe2702c41de4d1ba2`. It passed 484 browser cases, 152 frontend tests, 10 backend tests and four account fixtures. Four cold desktop and mobile cases passed in both themes against the exact public build.
- The [separate provider check](https://github.com/rishadamin001/research-tracker-app/actions/runs/48531881737) encountered OpenAlex throttling and a Europe PMC mobile timeout.
- Atlas Reader highlights resume at the existing canvas and page-text extraction. Start by prototyping selectable text over the canvas and converting selection rectangles to page-relative coordinates. Bind highlights to the existing PDF digest and page number. Verify zoom, rotation and page changes before wiring highlights into evidence.

## 0.23.0 Atlas Reader page notes

- [Permanent UI and interaction guidelines](README.md#ui-and-interaction-guidelines) apply to future changes in roadmap order. This release uses the existing Reader layout, dialogs, and design tokens.
- Atlas Reader can create, edit, download, and delete one local note per page. Notes use the saved reference identity, SHA-256 of the PDF bytes, and PDF page number. Reattaching identical bytes restores the matching notes. Replacing a file preserves its old notes without showing them on the new PDF. Removing a standalone Library reference explicitly removes its attachments and notes.
- Notes are bounded to 4,000 characters and 200 pages across file versions per reference. A transactional revision check protects a newer note from a stale save or delete. Notes stay out of project backups and account sync. The Reader can download a plain-text copy for the current PDF.
- Four note unit tests and eight production Reader flows passed across desktop, mobile emulation, Firefox and WebKit, including axe scans and offline reopening. The existing guest Library fixture passed in its standard WebKit development harness after the production service worker interfered with its provider mock.
- [PR #33](https://github.com/rishadamin001/research-tracker-app/pull/33) passed and [Pages run 48517743857](https://github.com/rishadamin001/research-tracker-app/actions/runs/48517743857) verified and deployed `046ee2fa7768319cdf6af856f0e0085faa59b35d`. The required gate passed 476 browser cases, 152 frontend tests, 10 backend tests and four account fixtures. Four desktop and mobile Reader workflows passed against the exact public build, including offline reload and same-name replacement.
- The independent provider workflow passed on the PR. Its [merge run](https://github.com/rishadamin001/research-tracker-app/actions/runs/48517743920) could not reach Europe PMC on the first page in desktop and mobile probes. The app offered retry and alternate providers.
- Next: prototype selection-based highlights with page-relative coordinates and the existing PDF digest. Verify they stay aligned through zoom and page changes before linking annotations into evidence.

## 0.22.1 public discovery, performance and accessibility

- Added Pages-only canonical, social and application metadata, a real Home screenshot preview, and Search Console instructions. The academic link sample found restricted responses and no confirmed broken destinations.
- Home defers writing and citation packages, reducing decoded initial script bytes by 49% in the local comparison. Warmed writing and Reader assets remain available offline. The Journey entrance retains text contrast and the Reader supports keyboard focus in the zoomed page.
- Local typecheck, lint, Pages artifact checks and 34 focused browser cases passed, including Reader keyboard use, offline reopening, manuscript editing and pagination recovery.
- [PR #32](https://github.com/rishadamin001/research-tracker-app/pull/32) passed and [Pages run 48508049414](https://github.com/rishadamin001/research-tracker-app/actions/runs/48508049414) verified and deployed `44c1a41503ec9c21c44505e9c156cb46bdec8593`. It passed 472 browser cases, 148 frontend tests, 10 backend tests and four account fixtures. The separate live provider workflow passed.
- Verified the exact public revision and HTTPS, canonical, social image and JSON-LD. Four desktop and mobile public workflows passed, including Word export and reopening a saved PDF offline. Seeded Manuscript Studio, Evidence Desk and Reader dialog samples returned no axe violations in the local desktop and mobile scans. See the [maintenance audit](docs/SEO-PERFORMANCE-ACCESSIBILITY-AUDIT.md) for measurements, tradeoffs and rollback.
- Atlas Reader annotation design has resumed. Start with bounded local page notes keyed by the existing reference identity, a SHA-256 digest of the original PDF bytes and the rendered page number. Next implement and test save, edit and delete through offline reload and file replacement. Replacement files must never inherit page anchors from different bytes. Evidence links follow once those checks pass.

## 0.22.0 Atlas Reader and manuscript corrections

- Manuscript counts use editor document text, including populated table cells, and omit structure and Atlas citation locators. Tests cover the reported five-word sentence, empty tables, formatting and citation groups.
- Actions run 47594212230 returned 40 Crossref results after a retried second-page CORS failure. The diagnostic previously classified the recovered network event as an application error. Provider transport events now remain in the diagnostic report, while missing results and application exceptions still fail the check. The Crossref request budget supports two bounded attempts. Repeated CORS failures, downtime or cooldowns can still block a page. Earlier results stay available and a retry requests the same offset.
- Atlas Reader reuses the DOI/reference-keyed, 25 MB local Library attachment store. New records are versioned and old records remain readable. Reading, page navigation, zoom and evidence/citation page anchors use a same-origin PDF.js worker. PDFs stay device-local and are outside JSON, encrypted and snapshot backups. Download original files separately. The optional reader code is cached after first use for offline reopens. Highlights, saved notes and annotation-to-evidence capture are the next Reader milestone.
- [PR #31](https://github.com/rishadamin001/research-tracker-app/pull/31) passed the required checks. The first Pages run caught a race in the mobile test setup. The test now waits for the Filters control through the shared mobile helper and passed three consecutive local repetitions.
- [Pages run 47605924654](https://github.com/rishadamin001/research-tracker-app/actions/runs/47605924654) verified and deployed `2c727a5cb9821636e841d26d5a3b2bcb5c786e18` with 472 browser cases, 148 frontend tests, 10 backend tests and four account fixtures. [Live provider diagnostics](https://github.com/rishadamin001/research-tracker-app/actions/runs/47605924715) passed. Four desktop and mobile workflows passed against the exact public build, including document retention, Word export, and offline PDF reopen at an evidence page.
- Next: design and verify locally saved, page-anchored reader annotations before linking them into evidence.

## 0.21.1 Manuscript Studio corrective patch

- Reproduced the misaligned outline spotlight on public 0.21.0. The stage animation retained a transform after its transition, changing the fixed-position containing block. The shared tour now renders at viewport level and follows the visible control, including scroll, resize, sticky header clipping and fullscreen changes.
- Manuscript steps retain the existing targets and use Finish on the final step. Geometry tests check all six steps, arrows, coach bounds, replay, and overlay cleanup. Footer, backups and build metadata read the package version. Online app-shell navigation requests revalidation and retains the existing offline fallback.
- [PR #30](https://github.com/rishadamin001/research-tracker-app/pull/30) passed the mandatory gate. [Pages run 47594212202](https://github.com/rishadamin001/research-tracker-app/actions/runs/47594212202) verified and deployed `70f4025ba991654af9ef612dfeb4b1261c8a1b4c` with 464 browser cases, 147 frontend tests, 10 backend tests and four account fixtures.
- Public desktop and mobile emulation verified all six targets, the exact build SHA and the 0.21.1 footer. Twelve public captures are in `outputs/atlas-0.21.1-walkthrough-screenshots.zip` in the shared workspace. Separate public literature provider diagnostics passed on the PR and failed on the merge run 47594212230.
- Next: begin the Atlas Reader milestone with bounded local PDF attachments and page navigation when requested.

## 0.21.0 Manuscript Studio 2.0

- Milestone 1 uses the existing writing route, Tiptap editor, research tools, citeproc, and local workspace. Home, My Research, Academy and Command Center open the studio. The no-project chooser can create or open an existing project, or run an in-memory practice draft.
- The Writing Journey saves and resumes conditional decisions, imports recorded context, and proposes an editable outline without moving draft text or evidence. The Writing Mentor uses section, approach, saved records and explicit editable search terms. Progress uses draft, source, review and recorded-analysis activity.
- The editor supports slash commands, visual tables with rows, columns, captions and alignment, and editable grouped citations with per-source locators. Existing storage and export paths remain authoritative. Table and citation syntax round-trips through existing source fields, with optional validated Journey and revision-state fields. The only added dependency is the MIT-licensed Tiptap table extension at the existing editor version.
- Scholar search retains bounded existing cache and cancellation and offers explicit Crossref and Europe PMC recovery options. Public published passages, PDFs and persistent annotations are still outside this milestone.
- Released through [PR #29](https://github.com/rishadamin001/research-tracker-app/pull/29). After correcting a WebKit caption caret issue, the full PR gate passed. [Pages run 47551272173](https://github.com/rishadamin001/research-tracker-app/actions/runs/47551272173) verified and deployed commit `326d16013375418ebfaff8dfa43c1512f9064f9e`. It passed 460 browser cases, 147 frontend tests, 10 backend tests, four account fixtures, PKCE, recovery, DOCX package and Pages artifact checks.
- Four desktop and mobile workflows passed against that exact public 0.21.0 build, including the conditional journey, visual table, grouped citation editing, Word export and offline edits retained after reload. Local production layout checks covered 320 to 1280 CSS pixels. No Android device was connected. The 26 public captures are in `outputs/atlas-0.21.0-screenshots.zip` in the shared workspace.
- Separate external provider diagnostics encountered a Europe PMC timeout and a Crossref pagination failure. The prior check passed with the same scholarly search code before the caret-only correction. The in-app quota recovery flow was verified with isolated provider responses.
- Next: start Atlas Reader with local PDF attachments and a side-by-side reader. Define attachment size and recovery bounds, then verify page navigation and source anchors before adding annotation-to-evidence capture.

### Remaining Manuscript Studio 2.0 roadmap

1. Atlas Reader. Start with a local, size-bounded PDF import and versioned attachment storage. Add PDF reading, zoom and search, local highlights and notes with page anchors, evidence capture, citation navigation, and permitted published examples with provenance and rights labels.
2. Literature Intelligence. Reuse Citation Neighborhood for interactive maps and related-paper discovery. Add source comparison, synthesis matrix, argument and candidate-gap canvases, and stable manuscript links.
3. Atlas Data Lab. Build private CSV inspection, descriptive statistics, charts, reproducible result records and manuscript traceability. Validate selected inferential tests against reference results before enabling them. Add manual qualitative coding and support for reporting limits and data stewardship.
4. Research Productivity. Add named and bounded recovery versions, difference view and restore as copy. Add Quick Capture, smart collections, presets, project planning and goals, a local questionnaire designer, and deterministic language tools. Improve full-document editing, figures, equations, structured captions, task and evidence anchors, and advanced formatting where exports can preserve them.
5. Review and Publishing. Extend structural integrity checks, scope-specific reporting guidance, existing journal and conference preparation, reviewer responses linked to versions, and validated exports.
6. Optional intelligent assistance, collaboration, and cloud sync. Require separate review of feasibility, consent, data boundaries, security and cost before activation.

## 0.20.0 Atlas Manuscript Studio

- The compact Manuscript Studio combines a visual Tiptap editor, collapsible outline and navigation, and a Research Desk. On phones the outline and Research Desk open as sheets while the editor retains its selection.
- Added optional manuscript setup and editable scaffolds, with additive outline and citation-style fields in the existing project schema. Legacy freeform text, section content and citation/evidence identifiers remain restorable. Added a custom-section backup round-trip test.
- Headings, bold, italic, lists, quotes and interactive numbered citations render while editing. The editor preserves existing section text and numbered IDs using the same stored source, without rewriting drafts when opened. Formatted preview and Markdown/DOCX exports share the existing CSL processor. The browser tests exercise editing, citation details, mobile sheets, reload and existing export behavior.
- Guided Explorer offers project-informed setup, section examples and editable search suggestions. Suggestions populate the search field only when chosen. Focus Studio leaves guidance available on demand.
- Grouped citation editing, paragraph-level anchors, visual table editing and advanced formatting remain pending. Existing Markdown tables are preserved and can be rendered in Word exports and previews.
- Future milestones: Atlas Reader, Atlas Literature Map, Atlas Data Lab, advanced reporting preparation and optional intelligent writing assistance. The earlier product backlog below remains available.
- Released through [PR #28](https://github.com/rishadamin001/research-tracker-app/pull/28). The final PR checks and live literature-provider diagnostics passed. [Pages run 47515180055](https://github.com/rishadamin001/research-tracker-app/actions/runs/47515180055) verified and deployed commit `0079f7d5cd46eeec4f0144a74d4cb7afe3cc3916` with 456 browser cases, 145 frontend tests, 10 backend tests, four account fixtures, and passing PKCE, recovery and artifact checks.
- Verified the exact public 0.20.0 build in desktop and mobile browsers. Guided setup, visual editing, mid-paragraph citation placement, source details, notebook and evidence, preview, DOCX export and reload passed with a sample project. Mobile reflow passed at 320, 360, 375, 390, 412 and 430 CSS pixels. No Android device was connected. The before-and-after screenshots are in `outputs/atlas-0.20.0-screenshots.zip` in the shared workspace.
- Next: no release work remains for 0.20.0. Resume the deferred editor enhancements or physical-device verification when requested.

## 0.19.2 Mobile workspace

- Based on main at 3547edd, which includes the newer Library, project portability, and Word export changes.
- Added a compact mobile toolbar and bottom navigation, More and New sheets, and mobile Discover filters. Atlas Journey starts immersive from mobile entry points and opens its research canvas in a sheet.
- Reused the desktop routes and components, with compact mobile page spacing, recent projects, and secondary backup, recovery, and privacy panels.
- PR #27 passed 452 browser tests, 143 frontend tests, 10 backend tests, and four account tests. GitHub Pages run 47421781885 published commit 9b485d0735e2d7bd181c6d43f2822cce0bf41899.
- Verified the live build at 390 CSS pixels through Home, Discover filters, immersive Atlas Journey, and the Google sign-in redirect. Before and after screenshots are in the workspace outputs directory.
- Physical-device, Android wrapper, and native keyboard testing remain pending. Mobile browser verification used emulation, and account automation used isolated test credentials.

## 0.19.1 Guided Explorer activation

- Added a versioned Guided Explorer introduction for fresh and returning users and first-visit invitations for supported sections. Prior section completion and skip choices are respected. Both modes retain manual walkthroughs with real control highlights and directional arrows.
- Preferences can replay all tutorials independently of projects and lesson work. Focus Studio has a compact, opt-in tools guide.
- Local typecheck, lint and desktop/Pixel 7 returning-user visual checks passed.
- PR #25 passed checks (run 47258205588) and live provider diagnostics (run 47258205815), then merged as 20bbb2f5e629fafac95c7e353182914f16acfb57. The release checks passed 432 browser cases, 140 frontend tests, 10 backend tests, four account browser tests, PKCE, backup recovery, and Pages artifact validation.
- Pages run 47260265782 passed verification and deployed 0.19.1. The public site at https://rishadamin001.github.io/research-tracker-app/#overview reported the exact merged SHA.
- Live Chromium desktop and Pixel 7 emulation verified that a user with a sample project and previous tour completion receives the new introduction from Focus Studio, sees the first Discover invitation and spotlight arrow, keeps the project, and is not prompted again after skipping and reloading. Published captures are in work/atlas-0191-preview/published.
- Next: no remaining 0.19.1 work. Resume the existing publishing or account backlog only when requested.

## 0.19.0 Guided Explorer and Focus Studio

- Shared workspace selector retains the same route, active project, forms, search and account. Both modes can open short walkthroughs with the existing spotlight. Guided Explorer adds a collapsible Research Navigator and editable examples; example insertion requires an empty destination.
- Focus Studio adds the Atlas Command Center, keyboard shortcuts, metadata-based and named Library collections, compact results, source stepping in the Evidence Desk and Zen Writing. Existing search, screening, evidence, citation, export and backup models are reused.
- Deferred: isolated Playground, additional studio presets, configurable evidence columns, bulk screening, dedicated Quick Capture, favorites, Bangla glossary, and additional examples and first-encounter tour invitations. The publishing and account backlog below remains open.
- Local typecheck, lint, 140 frontend tests and six targeted desktop/mobile cases passed. The backup compatibility fix kept automatic density represented by an absent setting in JSON.
- PR #24 passed run 47231240847 and merged. Pages run 47233609978 published 4c9e2f6302693fd260205c21ab516f7be5a0da4a. All 428 browser cases, 140 frontend tests, 10 backend tests, four account browser tests, PKCE, backup recovery, and artifact checks passed.
- Live desktop and mobile verified the exact build, mode switching, Discover spotlight, example insertion, command routing, compact Library collections, Zen draft and Research Navigator without page errors. Captures are in work/atlas-019-preview and use fictional project data.
- Next: use the existing publishing backlog as the next publishing milestone. Verify second-device profile sync and protected account deletion separately.

## 0.18.2 navigation freedom and publishing guide

- Shipped default Atlas Journey navigation, optional immersion, draft recovery, and confirmation when saving fails. Release verification caught a WebKit focus race. The follow-up commit moves focus during the step transition so it cannot steal focus from the next input.
- Publish opens the publishing guide and exposes direct routes to Journal Match, Venue finder, Conference Finder, and submission tools. Existing Journal Match results use shared publication cards with available logos and quartiles. Conference Finder retains its browsing, filtering, tracker and calendar tools. Project journal shortlists and preparation checklists already exist.
- Pending publishing requirements: make Conference Finder the default Publish view; build the dedicated four-path conditional Journal Explorer; import manuscript fields from an existing project; add side-by-side comparison; modernize the Conference Finder interface; unify the publishing shortlist and preparation progress. Resume with the default route and Journal Explorer paths.
- PR #23 merged the original commit 2b47ff929f2497adfd6f458a530698a1dd22897b and its WebKit fix after the full checks passed (run 47197413332). Pages run 47200430652 published 46c9ad6c41a12ad2ec403a04c2270205693734f6 after 420 browser cases, 140 frontend tests, 10 backend tests, four account browser tests and the required release checks passed.
- Live desktop and mobile verified the exact commit, workspace navigation, immersive exit, draft recovery, active project, and Publish deep links. Public-site screenshots are in work/atlas-0182-preview.

### Release completion

Reuse existing commits and targeted results. Push the branch, wait for mandatory PR checks, merge, deploy with the existing GitHub Pages gate, and verify the public build identity and affected flows. Report the live version, deployed commit, checks, public URL and open requirements.

## 0.18.1 permanent Home and applied Academy

- Home keeps its three starting cards with or without an active project. Project activity belongs to My Research. Atlas Journey is in primary navigation, with resume, reset confirmation and return to the active project. Shared paper identity, quartiles, ranking source and previews are used in Discover and Journey. Academy progress comes from actual research work.
- PRs #20–22 released commit 623db118da96754cdc45627a914a67f043be6097 through Pages run 47182675516. All 408 browser cases, 140 frontend tests, 10 backend tests, four account browser cases, signed-in Home and PKCE checks, exports and artifact checks passed.
- The earlier gates caught a missing backup verification receipt and a same-tab refresh defect. The receipt now appears in My projects and updates after verification without reloading. Encrypted backup and restore cases passed.
- The live desktop and mobile checks confirmed the exact commit, Home before and after project creation, My Research, Journey, draft-only paper saving, Academy progress and reduced motion. Screenshots are in the workspace's work/atlas-0181-preview folder. The paper-card screenshots use a controlled publication fixture.
- Next independent account work remains second-device profile sync verification and protected account deletion. No backend or hosting configuration changed.

## 0.18.0 Atlas Journey

- Shipped the browser-local conditional journey, early literature previews, an editable research canvas and confirmed project transfer. Existing project values and references are preserved. Learn uses worked examples and direct project-tool links. The shared editorial design supports both themes and reduced motion.
- Tested experiences, building/evaluation, comparison, reviews and open exploration. Local checks covered dependency invalidation, draft reload, additive transfer, 320 px reflow, accessibility and a six-check production backup/offline smoke.
- PR #19 deployed source commit 096e79f397e331ff49e23a2af8285ccecc07b4 in Pages run 47088987842. All 404 browser cases, 140 frontend tests, 10 backend tests, four account browser tests, PKCE, dependency, export, production policy and artifact checks passed.
- The live site served the exact commit. Desktop and mobile verified guest review branching, reload, explicit project transfer, reduced motion and nine Learn guides with no page errors. Europe PMC returned real hypothyroidism papers and one was saved during the desktop check. Before/after screenshots are in the workspace's work/journey-preview folder.
- Journey drafts stay in this browser and enter project backups after transfer. Next independent account work remains a second-device profile sync check and protected account deletion. No auth or backend configuration was changed.

## 0.17.0 Atlas Academy

- Interactive Learn dashboard, nine modules and a single five-step lesson player. Existing examples, reference sections, project actions, and local progress records retained. Added private mastery milestones, due reviews, multiple selection, Focus shortcuts, and an optional question template that transfers edited wording as a project draft.
- Local typecheck and lint passed. Targeted tests cover legacy progress, retries, project transfer, beginner navigation, and desktop/mobile accessibility. A separate 320 px check passed keyboard focus, reduced motion and reflow. The attachment contained a text brief; before/after screenshots were captured from the existing live build and this implementation.
- PR #18 deployed `405ce6ac387a4f65dad5cf9f9902b37736a23e6e` via Pages run `47063211661`. All 416 browser cases, production policy, account fixtures and backup/offline smoke passed. Live desktop and mobile confirmed the deployed build, nine modules, multiple-selection feedback, mastery after reload and layout. Before/after and lesson screenshots are in the workspace's `work/academy-preview` folder.
- Next: independent device profile sync and secure account deletion remain open from earlier releases. No backend, account policy or cloud storage changes were needed for Academy.

## 0.16.0 conference discovery

- A: Shared red destructive buttons and native chevron disclosures, safer removal dialogs and a first-lesson shortcut. Changes in `src/app/polish.css` and the affected workspace and evidence components.
- B: Conference Discovery validates a bundled catalogue of 18 organizer-linked records (eight in Bangladesh, ten international). Search, combined filters, sorting and pagination are local. Invalid imports retain the supplied last valid catalogue. ConferenceAlert documents a free key-based API, but an unauthenticated probe redirected and public redistribution/cache rights were not verified. Automatic ingestion remains disabled. To enable it later, obtain written cache/redistribution and attribution terms, request a free key and store it as a GitHub Actions secret before testing a single authenticated page.
- C: The existing tracker preserves saved entries and notes. Calendar links and ICS exports separate attendance and deadlines, handle all-day and verified UTC times, and support optional ICS alarms. Calendar access and automatic synchronization are outside this release.
- D: Version 0.16.0 deployed from `872864714cf6835e14d9c884612aedd266debfc5` through PR #17. Full release checks, production policies, auth fixtures and all 408 browser cases passed in Pages run `46959657561`. Five targeted unit tests, rendered destructive button contrast, 320 px reflow, reduced motion and keyboard disclosure passed. Live desktop and mobile emulation verified build identity, search, tracker reload and ICS export. The Google Calendar link reached Google; the signed-out mobile browser redirected to Google's Calendar product page. Live Brave confirmed an existing Google session and profile editor access without saving changes. Separate live provider diagnostics encountered upstream OpenAlex/Crossref errors; deterministic search tests passed. The public Pages release added no recurring infrastructure costs.
- Next: verify the signed-in Calendar editor on physical Android and verify profile sync on an independent device when available. Secure account deletion remains deferred. For future ingestion, request ConferenceAlert's written API cache and redistribution terms first, then store its free key in GitHub Settings → Secrets and variables → Actions as `CONFERENCEALERT_API_KEY` before running an authenticated sample.

## 0.15.0 private profiles

The owner reports that real Google sign-in now works. The earlier client-secret blocker below is historical. The existing Supabase project has the private `atlas_profiles` migration. The checked-in rollback-only isolation test passed with two synthetic authenticated accounts and the guest role. Users may export profile details and hide device activity from their profile. Projects, learning records, recent activity and backups stay local. Account deletion is deferred until a protected, verified deletion operation exists.

PR #16 merged and Pages deployed `851260260dba2514d2a3259847dc74d53197ce95`. Full release and deployment passed in run `46933435248`. Live Brave confirmed the build identity, real Google sign-in, loaded Google photo, verified-email label, profile creation and update, persistence through reload and a fresh sign-in, and logout. The original display name was restored and the local project count was unchanged. A separate live smoke check passed all six guest, backup, offline and mobile cases with zero browser errors. The profile export and activity visibility setting passed the mobile browser fixture.

Next: obtain confirmation of persistence in an independent browser profile or physical second device. Database isolation passed with two synthetic accounts under the real authenticated role. Keep cloud research storage disabled.

Work continues from main aea5de1 on codex/pages-supabase-auth. PostgreSQL staging work is retained separately on codex/postgres-staging and is outside this release.

Implemented the official Supabase JS client for existing project tnoeriblyzotelwizlgz with its public publishable key, PKCE, automatic code exchange, session persistence and refresh, tab state updates and local sign-out. Reused the account button, account dialog and Preferences entry. Pages keeps the Express account flag false and enables VITE_SUPABASE_AUTH_ENABLED. Project cloud storage controls are unavailable in this mode. IndexedDB and existing research storage are untouched.

Targeted verification passed production-build PKCE challenge/verifier comparison, callback exchange, session across reload, logout across reload, unavailable cloud storage controls and preservation of a separate local data sentinel. Synthetic auth responses exist only in the verification script.

Deployed version 0.14.1 at 6bfa89e74c6b7d2474bc7518e1fad127337eb82a through merged PR #14. The release suite and publication workflow passed. Live guest checks passed all six cases with zero browser errors, including full-field restore in a fresh context and offline reopening. See docs/smoke/production-latest.json.

Live Google account selection succeeded, but Supabase failed the external Google code exchange. Its auth log explicitly reports an invalid client secret. Owner must copy the active secret for the existing Google Web client into the Supabase Google provider settings and save. Keep credentials out of commits and chat. Then repeat live sign-in, verify callback and reload persistence, sign out, reload and verify guest mode. Real Supabase session and logout remain unverified until that correction. Automated PKCE/session/logout fixtures passed.

UI decluttering is deployed as Research Atlas 0.14.1 at e29463dbaf70f35f44557a4d0e3d40a3c1c08ecf, merged through PR #15 at 2b7e4ebe0ed6915d084630a512c9c200bcbac293. The header no longer repeats section names; the save sentence is a compact icon with accessible text/tooltip; the sidebar note is removed; search diagnostics and ranking/price explanations sit under Help; the brand and practice helper are smaller. Guest storage and search actions are unchanged. Local typecheck, lint, production build, desktop search/practice, mobile search and production-browser policy checks passed. Live-provider run 46751568674 and the full PR rerun 46751568630 passed. The Pages run 46766021200 passed verification and deployment on GitHub's standard free Ubuntu 24.04 runner. Live smoke confirmed the exact deployed commit, six guest/backup/offline/mobile checks and zero browser errors. A separate live mobile check confirmed the header, save icon, compact brand, Help and layout. The earlier Pages attempt 46758678784 failed one intermittent encrypted-backup browser test (403/404 passed), then its retry timed out downloading Ubuntu 26.04 packages; the runner pin resolved the package delay. Next: when the owner updates the existing Supabase Google provider client secret, verify real sign-in, reload persistence and logout on Pages. Keep cloud storage disabled until separately verified.

Release checks https://github.com/rishadamin001/research-tracker-app/actions/runs/46734560959
Pages verification and deployment https://github.com/rishadamin001/research-tracker-app/actions/runs/46739322959
