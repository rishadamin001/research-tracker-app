# Research Atlas 0.14.0 development record

## Resume here

The local release candidate is implemented in [draft PR #13](https://github.com/rishadamin001/research-tracker-app/pull/13) on `codex/atlas-014-accounts`. The last product code commit independently verified by CI is `caecd2202f2d92b857e0079e2dd0b1d6398f7ae6`. The public site served 0.13.0 at `e740a4d` when checked. Keep the static guest site and optional single-instance account server on their existing paths. The previous audit, architecture decisions, tests and screenshots below are the starting point for future sessions.

### Remaining work and exact next steps

1. **Real Google sign-in.** On 1 December 2026, the Google Cloud Clients page confirmed a one-character transcription error in the local public client ID. Corrected the ignored local credentials configuration, restarted the service and verified that its public config matches the registered Web client exactly. The owner confirmed successful sign-in in Brave and a single local account record was present. The owner verified persistence through reload, explicit upload and restore of a sample project as a new copy, and sign-out in Brave. The owner signed in with a second authorized Google account and confirmed that the upload from the first account was absent from the second online list. [Google setup guide](GOOGLE-AUTH-SETUP.md)
2. **Physical Android account flow.** The last device inventory showed no connected phone. Once a phone and an approved compatible test origin are available, verify sign-in, the browser return, session persistence, account switching, sign-out, Android Back, offline edits and upload after reconnection, export/import and reopening. Record the device model, Android version, build revision and outcomes here. The desktop and emulated mobile results below cover synthetic identities.
3. **Public account readiness.** Approval, a persistent private disk and a reviewed HTTPS configuration are prerequisites. Follow [hosting and accounts](HOSTING-AND-ACCOUNTS.md) for the host decision, backup retention and restore drill, process restart and redeploy checks, and secure cookie verification. Public accounts and Play publication are outside the local milestone.
4. **After a code change.** Run the relevant targeted suite first. From `research-atlas`, use `npm.cmd --prefix backend test` for the API or `npm.cmd run test:accounts` for browser account behavior. Before release, require the full [Research Atlas checks](https://github.com/rishadamin001/research-tracker-app/actions/workflows/research-atlas.yml) and [live-provider checks](https://github.com/rishadamin001/research-tracker-app/actions/workflows/research-atlas-providers.yml) for the candidate. Record the checked revision and run links here. Documentation-only edits can reuse the product evidence below when the code and workflows match.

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
- [x] GitHub Actions passed for `caecd22`. The full checks covered Linux backend tests, dependency audits, type checking, lint, unit tests, DOCX validation, build and content policy, synthetic account browsers, recovery smoke tests and the complete Chromium, Firefox and WebKit regression suite. The separate live-provider workflow passed Crossref preview and production diagnostics and public literature searches. [Full checks](https://github.com/rishadamin001/research-tracker-app/actions/runs/46514545565) · [Live-provider checks](https://github.com/rishadamin001/research-tracker-app/actions/runs/46514545419)
- [x] GitHub Actions passed for the documentation revision `540f931`. The live-provider job passed on retry after Crossref recovered from a browser request failure and Europe PMC timed out in the initial mobile run. [Full checks](https://github.com/rishadamin001/research-tracker-app/actions/runs/46578801283) · [Live-provider checks](https://github.com/rishadamin001/research-tracker-app/actions/runs/46578801214)
- [x] Owner-tested Google sign-in, reload, sample upload and restore, sign-out and isolation across two Google accounts in desktop Brave.
- [ ] Physical Android account test remains outstanding.

The account-enabled Playwright suite uses an isolated temporary API, real session cookies and JSON storage, and a synthetic Google identity adapter. It exercises the two user identities through the account panel and includes an axe check of the account dialog. The latest Android device inventory was empty. Physical mobile OAuth, public TLS cookies and host persistence remain unverified. No public account backend or Play build was deployed.

## Guest frontend release

The owner approved the GitHub Pages frontend release on 1 December 2026. The Pages build pins account features off and checks the final upload contents after browser tests. A clean local production build passed the file and browser-policy checks with local account development enabled in the separate development server. Hostinger VPS environment, service configuration, proxy boundaries and validation steps are in [hosting and accounts](HOSTING-AND-ACCOUNTS.md). The release workflow runs the full suite against the merge revision before uploading the static output. Verify the deployed revision and exercise the public guest journey after deployment.

The first release audit stopped on GHSA-ghv9-86vm-4v8m. Updated the ESLint development dependency cross-spawn from 7.0.6 to 7.1.2. The local full npm audit then reported zero vulnerabilities.

Live Europe PMC testing reproduced a successful full-metadata response taking 23.8 seconds, beyond the previous 12-second request limit. Europe PMC now allows 40 seconds per attempt within a 65-second total limit. All six focused provider request tests passed, including retry, cancellation and provider-specific timeouts.
