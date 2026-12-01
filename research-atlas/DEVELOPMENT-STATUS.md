# Pages Google sign-in

Work continues from main aea5de1 on codex/pages-supabase-auth. PostgreSQL staging work is retained separately on codex/postgres-staging and is outside this release.

Implemented the official Supabase JS client for existing project tnoeriblyzotelwizlgz with its public publishable key, PKCE, automatic code exchange, session persistence and refresh, tab state updates and local sign-out. Reused the account button, account dialog and Preferences entry. Pages keeps the Express account flag false and enables VITE_SUPABASE_AUTH_ENABLED. Project cloud storage controls are unavailable in this mode. IndexedDB and existing research storage are untouched.

Targeted verification passed production-build PKCE challenge/verifier comparison, callback exchange, session across reload, logout across reload, unavailable cloud storage controls and preservation of a separate local data sentinel. Synthetic auth responses exist only in the verification script.

Next run the required release workflow, deploy through existing Pages controls, verify the public commit, Google authorization redirect, callback/session persistence and logout with a real owner account. A successful authorization page alone does not establish a successful session. Record actual deployed revision and real test result here.
