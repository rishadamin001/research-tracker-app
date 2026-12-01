# Move beyond a single JSON writer

Migrate when collections approach the per-account limit, write contention becomes measurable, or a second server must access the same state. SQLite with transactions suits a single machine. PostgreSQL can serve multiple application instances. Move profiles and session revocation state too before scaling out.

Implement the ResearchStore contract with account-scoped list/create/update/delete and transactional batch copy. Start with a projects table containing owner_id, id, revision, created_at, updated_at and validated JSON. Use a unique key on (owner_id,id) and update conditionally on both owner and expected revision. Retain random internal IDs, the Google-sub mapping, and the exact REST response shapes. Introduce migrations with schema versions.

Stop writes, take a private backup, verify checksums and schemas, then import inside a transaction. Compare account counts, online IDs, revisions and full project payloads before switching. Verify isolation and concurrent-write conflict tests with both adapters. Invalidate active sessions or explicitly migrate them. Roll back from the pre-migration snapshot before reopening writes if checks fail. Once new edits exist, export and reconcile them before rolling back.
