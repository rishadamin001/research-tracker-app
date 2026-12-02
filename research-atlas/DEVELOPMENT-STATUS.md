# Pages Google sign-in

## 0.15.0 private profiles

The owner reports that real Google sign-in now works. The earlier client-secret blocker below is historical. The existing Supabase project has the private `atlas_profiles` migration. The checked-in rollback-only isolation test passed with two synthetic authenticated accounts and the guest role. Users may export profile details and hide device activity from their profile. Projects, learning records, recent activity and backups stay local. Account deletion is deferred until a protected, verified deletion operation exists.

Next: run the Pages release gate, confirm the deployed commit, then verify profile edits across two browser/device sessions, logout and real-account isolation. Do not use actual research data as a test fixture.

Work continues from main aea5de1 on codex/pages-supabase-auth. PostgreSQL staging work is retained separately on codex/postgres-staging and is outside this release.

Implemented the official Supabase JS client for existing project tnoeriblyzotelwizlgz with its public publishable key, PKCE, automatic code exchange, session persistence and refresh, tab state updates and local sign-out. Reused the account button, account dialog and Preferences entry. Pages keeps the Express account flag false and enables VITE_SUPABASE_AUTH_ENABLED. Project cloud storage controls are unavailable in this mode. IndexedDB and existing research storage are untouched.

Targeted verification passed production-build PKCE challenge/verifier comparison, callback exchange, session across reload, logout across reload, unavailable cloud storage controls and preservation of a separate local data sentinel. Synthetic auth responses exist only in the verification script.

Deployed version 0.14.1 at 6bfa89e74c6b7d2474bc7518e1fad127337eb82a through merged PR #14. The release suite and publication workflow passed. Live guest checks passed all six cases with zero browser errors, including full-field restore in a fresh context and offline reopening. See docs/smoke/production-latest.json.

Live Google account selection succeeded, but Supabase failed the external Google code exchange. Its auth log explicitly reports an invalid client secret. Owner must copy the active secret for the existing Google Web client into the Supabase Google provider settings and save. Keep credentials out of commits and chat. Then repeat live sign-in, verify callback and reload persistence, sign out, reload and verify guest mode. Real Supabase session and logout remain unverified until that correction. Automated PKCE/session/logout fixtures passed.

UI decluttering is deployed as Research Atlas 0.14.1 at e29463dbaf70f35f44557a4d0e3d40a3c1c08ecf, merged through PR #15 at 2b7e4ebe0ed6915d084630a512c9c200bcbac293. The header no longer repeats section names; the save sentence is a compact icon with accessible text/tooltip; the sidebar note is removed; search diagnostics and ranking/price explanations sit under Help; the brand and practice helper are smaller. Guest storage and search actions are unchanged. Local typecheck, lint, production build, desktop search/practice, mobile search and production-browser policy checks passed. Live-provider run 46751568674 and the full PR rerun 46751568630 passed. The Pages run 46766021200 passed verification and deployment on GitHub's standard free Ubuntu 24.04 runner. Live smoke confirmed the exact deployed commit, six guest/backup/offline/mobile checks and zero browser errors. A separate live mobile check confirmed the header, save icon, compact brand, Help and layout. The earlier Pages attempt 46758678784 failed one intermittent encrypted-backup browser test (403/404 passed), then its retry timed out downloading Ubuntu 26.04 packages; the runner pin resolved the package delay. Next: when the owner updates the existing Supabase Google provider client secret, verify real sign-in, reload persistence and logout on Pages. Keep cloud storage disabled until separately verified.

Release checks https://github.com/rishadamin001/research-tracker-app/actions/runs/46734560959
Pages verification and deployment https://github.com/rishadamin001/research-tracker-app/actions/runs/46739322959
