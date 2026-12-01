# Pages Google sign-in

Work continues from main aea5de1 on codex/pages-supabase-auth. PostgreSQL staging work is retained separately on codex/postgres-staging and is outside this release.

Implemented the official Supabase JS client for existing project tnoeriblyzotelwizlgz with its public publishable key, PKCE, automatic code exchange, session persistence and refresh, tab state updates and local sign-out. Reused the account button, account dialog and Preferences entry. Pages keeps the Express account flag false and enables VITE_SUPABASE_AUTH_ENABLED. Project cloud storage controls are unavailable in this mode. IndexedDB and existing research storage are untouched.

Targeted verification passed production-build PKCE challenge/verifier comparison, callback exchange, session across reload, logout across reload, unavailable cloud storage controls and preservation of a separate local data sentinel. Synthetic auth responses exist only in the verification script.

Deployed version 0.14.1 at 6bfa89e74c6b7d2474bc7518e1fad127337eb82a through merged PR #14. The release suite and publication workflow passed. Live guest checks passed all six cases with zero browser errors, including full-field restore in a fresh context and offline reopening. See docs/smoke/production-latest.json.

Live Google account selection succeeded, but Supabase failed the external Google code exchange. Its auth log explicitly reports an invalid client secret. Owner must copy the active secret for the existing Google Web client into the Supabase Google provider settings and save. Keep credentials out of commits and chat. Then repeat live sign-in, verify callback and reload persistence, sign out, reload and verify guest mode. Real Supabase session and logout remain unverified until that correction. Automated PKCE/session/logout fixtures passed.

UI decluttering merged through PR #15 at 2b7e4ebe0ed6915d084630a512c9c200bcbac293. The header no longer repeats section names; the save sentence is a compact icon with accessible text/tooltip; the sidebar note is removed; search diagnostics and ranking/price explanations sit under Help; the brand and practice helper are smaller. Guest storage and search actions are unchanged. Local typecheck, lint, production build, desktop search/practice, mobile search and production-browser policy checks passed. The live-provider run 46751568674 passed. The full release suite initially passed 403/404 browser cases; a WebKit automation-session timeout in the encrypted backup test was rerun unchanged and the entire suite passed on run 46751568630. Publish and verify the Pages site next. The separate Google client-secret blocker above remains.

Release checks https://github.com/rishadamin001/research-tracker-app/actions/runs/46734560959
Pages verification and deployment https://github.com/rishadamin001/research-tracker-app/actions/runs/46739322959
