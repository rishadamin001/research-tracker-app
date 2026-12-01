# Staging development

## Baseline

GitHub Pages remains at verified 0.14.0 deployment 023507c. Main includes the release evidence commit aea5de1. Work continues on codex/postgres-staging.

## Completed in this milestone

- Confirmed existing Supabase tnoeriblyzotelwizlgz is healthy, Singapore, Free.
- Confirmed Render My Workspace is Hobby with no card on file. Existing bd-ai-sales-agent was read only.
- Applied migration atlas_private_storage to staging. Accounts, versioned JSON project collections with previous copies, and hashed sessions use a private schema with RLS and no public API grants.
- Added PostgreSQL adapters, transactional account serialization, project revision locking, rollback, previous-copy recovery, session expiry and revocation.
- Reused existing project mutations and validation. Success responses wait for transaction commit.
- Added optional same-origin compiled frontend serving and Render binding with persistent PostgreSQL required.
- Paper search already deduplicates by ID and DOI and focuses the first new result in an effect. Existing continuation tests explicitly check focus. No additional UI change made without a reproduced failure.

## Tests

Backend TypeScript and lint passed. Existing Windows backend suite passed 9 tests with one POSIX-only skip. Initial restart failure came from changing its existing readiness log contract, which has been restored. The isolated restart test then passed. Full suite is reserved for the final candidate.

## Blockers and exact next steps

1. Supabase dashboard is waiting for owner sign-in in Brave. Direct PostgreSQL TLS verification returned SELF_SIGNED_CERT_IN_CHAIN even using Windows trust. Download the project CA from Database Settings and set NODE_EXTRA_CA_CERTS. Keep verify-full. The supplied password is stored only in ignored backend/.env.staging. Do not print it.
2. Run PostgreSQL integration tests with ATLAS_TEST_DATABASE_URL loaded privately from that file. Test adapters against staging before deployment. No real user records have been migrated or uploaded.
3. Confirm Free Render service creation shares the 750 monthly instance hours with the existing AI agent. Check current workspace usage before creating staging. No new service has been created.
4. Configure one Free Singapore Node service on the staging branch, with build from research-atlas, account frontend enabled, and backend runtime on the same HTTPS origin. Use private DATABASE_URL and session secret, exact APP_ORIGIN, NODE_EXTRA_CA_CERTS, HOST=0.0.0.0, NODE_ENV=production. Never use JSON runtime storage on Render.
5. Obtain actual Render URL, register that exact HTTPS origin in the existing Google OAuth client, verify real sign-in and Secure/HttpOnly cookies, two-account isolation, sample upload/restore and restart persistence.
6. Run full release workflow once, publish the staging candidate, save evidence and commit this record with actual IDs and URL.
