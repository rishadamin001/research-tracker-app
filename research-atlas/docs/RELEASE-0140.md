# Research Atlas 0.14.0 development record

The starting revision is e740a4db89441c1f1356549a5efcb460a4369d61. The active app uses React, IndexedDB and the Zod schema in src/lib/model.ts. The legacy root workspaces use a separate Express/SQLite server. The optional scholarly gateway serves provider requests. The Android launcher opens the hosted app in a browser. The 0.13 unit baseline passed 134/134 on Node 24.20.0.

## Verification checklist

The public Preferences screen was captured on 0.13.0 at revision e740a4d. Account screenshots use synthetic identities and a test sign-in button. Real sign-in uses the Google-rendered button. [Published Preferences before the update](verification/0140/published-preferences-before.png) · [Desktop sign-in](verification/0140/desktop-before-sign-in.png) · [Desktop upload](verification/0140/desktop-after-upload.png) · [Mobile sign-in](verification/0140/mobile-before-sign-in.png) · [Mobile upload](verification/0140/mobile-after-upload.png)

- [x] Fetch main, preserve the existing worktree and run the unit baseline.
- [x] Nine backend tests passed on Windows, including a real process stop/start, session persistence, complete project retrieval, concurrent revision checks, recovery, linked-path rejection and atomic write failure. A tenth test exercises POSIX permissions on Linux.
- [x] Google verifier and nonce/claim checks implemented. Synthetic HTTP tests cover cookie rotation, CSRF, revocation and two-user isolation.
- [x] Guest and account interfaces, explicit uploads, restore, revision conflict and account export tested in Brave on desktop and emulated mobile.
- [x] The local regression suite passed all 202 desktop and emulated-mobile cases. The existing unit suite passed 134 tests. Four separate account browser cases passed. Type checking, lint, and guest and account builds succeeded.
- [x] The Windows full-stack launcher served the frontend, proxied health and config, started in guest mode and released the storage lock on exit.
- [x] The research journey recorded screening, a located finding, interpretation and cited writing. DOCX and encrypted exports passed. A desktop run used a real Crossref search and synthetic Google identities, backed up the complete project, and restored its fields and relationships in a separate browser profile.
- [x] Live Crossref and OpenAlex returned two distinct pages. Europe PMC timed out in the initial desktop run. The subsequent research journey passed its Europe PMC continuation and recovery checks.
- [x] Owner setup instructions, hosting comparison, privacy review and [draft release PR](https://github.com/rishadamin001/research-tracker-app/pull/13).
- GitHub Actions reports per-revision results on the pull request.
- [ ] Record real Google and Android account results when owner configuration is available.

The account-enabled Playwright suite uses an isolated temporary API, real session cookies and JSON storage, and a synthetic Google identity adapter. It exercises the two user identities through the account panel and includes an axe check of the account dialog. The latest Android device inventory was empty. Real Google credentials, physical mobile OAuth, public TLS cookies and host persistence remain unverified. No public account backend or Play build was deployed.
