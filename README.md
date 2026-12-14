# Research Atlas

**Find literature, organize evidence, and plan your first research paper.**

A free, browser-local academic research workspace for students and early-career researchers. Research Atlas connects paper discovery, literature screening, study planning, writing, and publication checks in one guided workflow.

**[Open Research Atlas](https://rishadamin001.github.io/research-tracker-app/)** · [App guide](research-atlas/README.md) · [Release status](research-atlas/DEVELOPMENT-STATUS.md) · [Report an issue](https://github.com/rishadamin001/research-tracker-app/issues)

See the [workspace tools guide](research-atlas/README.md#workspace-tools) for saved searches, reading and project synchronization.

## What you can do

Research Atlas includes Guided Explorer, Focus Studio, Manuscript Studio, and the local PDF Reader. The public app supports optional Google sign-in for a private profile. Research projects stay in the browser. The optional local full-stack build also supports private online project copies. [Run the full stack on Windows](research-atlas/docs/LOCAL-DEVELOPMENT.md) · [Account architecture](research-atlas/docs/BACKEND-ARCHITECTURE.md)

| Workspace | What it helps you do |
| --- | --- |
| **Paper search** | Choose OpenAlex, Europe PMC or Crossref; manually retrieve up to 100 records per search, retain provider/filter/page history and export logs. Sort by quartile, provider relevance, citations, date or available cost. Open Scholar, PubMed, ResearchGate or Semantic Scholar query links externally. |
| **Literature & evidence** | Inspect, screen and record located findings in Evidence Desk, compare sources, review duplicate candidates and connect claims to writing. Exchange RIS/BibTeX references. |
| **Research planner** | Develop an autosaved question draft and explicitly save revisions; choose a reversible research pathway, review conditional designs, build a data management plan, and plan deadlines, budgets, submissions and reviewer replies. |
| **Researcher’s Notebook** | Record source-linked interpretations and next actions alongside located findings. Search and export notebook entries. |
| **Manuscript Studio** | Draft with citations and linked evidence. Compare saved versions and restore a draft as a new project. Export Markdown, DOCX or cited references. Review recorded-completeness prompts and export a Research Passport. |
| **Journal Match** | Find related publications, inspect supporting articles and ISSNs, and retain journal suggestions with query provenance. Unknown fees stay explicit. |
| **Conferences** | Distinguish curated events from external directories, save unverified personal leads, track dates and export calendar entries. |
| **Atlas Library** | Browse references across projects with quartiles, tags and reading states; link bibliography to another project while keeping project judgments separate. |
| **Your workspace** | Use Guided Explorer or Focus Studio with the same saved fields, a returning dashboard and project tabs. Follow explicit question versions and bounded history; recover local snapshots and download versioned backups. |

## Start using the app

1. [Open the live app](https://rishadamin001.github.io/research-tracker-app/).
2. Explore real paper examples from your interests, use **Discover** to search papers, or create a project in **My Research**.
3. Use **Library** for sources across projects, **Learn** for interactive practice and the planner, and **Publish** for venues, conferences and submissions.
4. Use **My projects → Export project → Download project backup** to move a single project, or **Download backup** to move the workspace. Use **Import backup** on the destination device. Use the [migration guide](research-atlas/docs/BACKUP-MIGRATION.md) when changing browser or website address.

Navigation has six destinations: Home, My Research, Discover, Library, Learn and Publish. Returning Home shows the active question and actual pending work. Projects share Overview, Question, Literature, Study, Evidence, Notebook, Write and Publish tabs. [Privacy & data](https://rishadamin001.github.io/research-tracker-app/#privacy), [Terms](https://rishadamin001.github.io/research-tracker-app/#terms) and [Support](https://rishadamin001.github.io/research-tracker-app/#support) are public.

The published app requires no paid subscription, payment card, or personal API key. Search requests go to external scholarly providers and are subject to their availability and limits. Project records stay in your browser.

## Run Research Atlas locally

Use **Node.js 24** and npm. The active app is in `research-atlas/`; run these commands from the repository root:

```sh
npm ci --prefix research-atlas
npm --prefix research-atlas run dev
```

Open **http://127.0.0.1:5174**.

```sh
npm --prefix research-atlas run build
npm --prefix research-atlas run preview
```

The production preview opens at **http://127.0.0.1:4173**. Local previews and the published site use separate browser storage; move projects with backup export/import.

## Repository map

```text
research-atlas/       Active Research Atlas app (React, TypeScript, Vite)
  src/               Application source
  public/            Static assets and installable app resources
  tests/             Automated checks
  docs/              Data-source notes, implementation status, smoke reports
.github/workflows/   Research Atlas checks and GitHub Pages publishing
supabase/            Research Atlas profile migrations and isolation tests
.nvmrc               Node.js version for development
.gitignore           Repository-wide exclusions (including legacy local data)
```

## Documentation

| Read this | For |
| --- | --- |
| [App overview](research-atlas/README.md) | Features, preferences, and everyday use |
| [Recovery checks](research-atlas/docs/MANUSCRIPT-RECOVERY.md) | Offline reload, large projects and physical devices |
| [Guidance and pathways](research-atlas/docs/GUIDANCE-WORKSPACE.md) | Task groups, mode changes and explicit question commits |
| [Evidence Desk](research-atlas/docs/EVIDENCE-DESK.md) | Source work, completeness review and Research Passport |
| [Writing Studio](research-atlas/docs/WRITING-STUDIO.md) | Section drafts, evidence links and local exports |
| [Research workflow](research-atlas/WORKFLOW.md) | How the guided research stages fit together |
| [Architecture](research-atlas/ARCHITECTURE.md) | Application structure and data design |
| [Journal quartiles](research-atlas/docs/JOURNAL-QUARTILES.md) | Ranking sources, matching, and limitations |
| [Publication costs](research-atlas/docs/PUBLICATION-COSTS.md) | Reading prices versus author publishing fees |
| [Search continuation](research-atlas/docs/SEARCH-CONTINUATION.md) | Page limits, reproducibility, history, and related papers |
| [Study planning](research-atlas/docs/STUDY-PLANNING.md) | Conditional methods, sourced guidance, and structured data plans |
| [Backup & migration](research-atlas/docs/BACKUP-MIGRATION.md) | Backup versions, integrity, and moving between origins |
| [Deep blueprint status](research-atlas/docs/DEEP-BLUEPRINT-STATUS.md) | Current release boundaries and planned later work |
| [Atlas Library](research-atlas/docs/ATLAS-LIBRARY.md) | Cross-project grouping, linking and current storage limitations |
| [Research trail](research-atlas/docs/RESEARCH-TRAIL.md) | Question versions, project event history and exports |
| [PDF audit status](research-atlas/docs/PDF-AUDIT-STATUS.md) | Previous audit requirements and limitations |
| [Testing](research-atlas/TESTING.md) | Verification coverage and results |
| [Deployment](research-atlas/DEPLOYMENT.md) | GitHub Pages publishing |
| [Contributing](research-atlas/CONTRIBUTING.md) | Development conventions |

## Data you can interpret

- **Quartiles:** matched POSI journal quartiles include their subject and edition. They are not interchangeable with SJR or JCR rankings and do not establish the quality of an individual paper.
- **Citations:** counts come from the scholarly provider and may differ from other databases.
- **Costs:** reading access and author publishing fees are separate. Missing prices remain unavailable rather than being treated as zero.
- **Conference dates:** source links and check dates help you verify listings. Calendar exports are copies and do not automatically update.
- **Library:** the unified Library currently derives its view from project references. When you delete a project, papers with no remaining project links stay in the Library with their bibliographic details. Attach local PDFs from the Library and open them at a recorded evidence page. Download PDF files separately when moving to another browser.
- **Storage:** browser storage can be cleared. The app reads local workspace envelopes 1 through 8 and imports backup versions 1 through 4. Workspace backups that include independent Library references use backup version 4. Reload all older tabs after updating and avoid importing newer backups into older app versions, whose parsers may omit new fields. Keep downloaded backups. Standalone search history is local and exported separately; Research Passport is not a restore backup.
- **Coverage:** each provider is bounded to five manually requested pages and does not prove exhaustive coverage. Methods suggestions and completeness prompts do not certify scientific quality. The [Release status](research-atlas/DEVELOPMENT-STATUS.md) records remaining human, device and content review. Completed release checks belong in [Testing](research-atlas/TESTING.md).

## Development checks

Run inside `research-atlas/`:

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install
npm run test:e2e
```

See [Contributing](research-atlas/CONTRIBUTING.md) before changing application behavior. Do not commit credentials or private research data, and keep the public app free of paid runtime requirements.

## Related project

The original React + Express + SQLite Research Space tracker now lives in its own repository: [Research Space Tracker](https://github.com/rishadamin001/research-space-tracker). Its original source, locked dependencies, tests and setup instructions have been preserved there. Research Atlas has its own frontend, optional backend and dependency lockfile under `research-atlas/`. Local databases are not tracked by Git; keep a separate backup before switching checkouts.
