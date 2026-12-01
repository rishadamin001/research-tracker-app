# Pages Google sign-in

Work continues from main aea5de1 on codex/pages-supabase-auth. PostgreSQL staging work is retained separately on codex/postgres-staging and is outside this release.

Implemented the official Supabase JS client for existing project tnoeriblyzotelwizlgz with its public publishable key, PKCE, automatic code exchange, session persistence and refresh, tab state updates and local sign-out. Reused the account button, account dialog and Preferences entry. Pages keeps the Express account flag false and enables VITE_SUPABASE_AUTH_ENABLED. Project cloud storage controls are unavailable in this mode. IndexedDB and existing research storage are untouched.

Targeted verification passed production-build PKCE challenge/verifier comparison, callback exchange, session across reload, logout across reload, unavailable cloud storage controls and preservation of a separate local data sentinel. Synthetic auth responses exist only in the verification script.

Deployed version 0.14.1 at 6bfa89e74c6b7d2474bc7518e1fad127337eb82a through merged PR #14. The release suite and publication workflow passed. Live guest checks passed all six cases with zero browser errors, including full-field restore in a fresh context and offline reopening. See docs/smoke/production-latest.json.

Live Google account selection succeeded, but Supabase failed the external Google code exchange. Its auth log explicitly reports an invalid client secret. Owner must copy the active secret for the existing Google Web client into the Supabase Google provider settings and save. Keep credentials out of commits and chat. Then repeat live sign-in, verify callback and reload persistence, sign out, reload and verify guest mode. Real Supabase session and logout remain unverified until that correction. Automated PKCE/session/logout fixtures passed.

UI decluttering in progress: removed the repeated section name from the top bar and the sidebar storage paragraph, made the brand compact, changed the visible save sentence to an icon with an accessible status/tooltip, moved search diagnostics and ranking/price explanations under Help, and shortened the practice lesson helper label. Guest storage and search actions remain intact. Typecheck, lint and production build passed. Targeted Brave desktop search and practice tests passed; mobile paper-search test passed. The Playwright CLI reports each case as passed but its local web-server process remains open and was stopped manually. Run the complete CI release suite once on the UI pull request, then merge/deploy only if green. The separate Google client-secret blocker above remains.

Release checks https://github.com/rishadamin001/research-tracker-app/actions/runs/46734560959
Pages verification and deployment https://github.com/rishadamin001/research-tracker-app/actions/runs/46739322959
