# Research Atlas REST API

All routes use /api/v1. Success returns `{"data":...}`. Errors return `{"error":{"code":"...","message":"..."}}`. Replies use Cache-Control: no-store. Authenticated requests require the Atlas session cookie. Mutations require the configured Origin and X-Atlas-CSRF headers. The browser also sends X-Atlas-Account on account-specific calls. All project IDs below are online record IDs.

| Method and path | Request or result |
| --- | --- |
| GET /health | Service status, independent of sign-in |
| GET /config | accountsEnabled and public googleClientId |
| GET /auth/csrf | Session CSRF token and fresh sign-in nonce |
| POST /auth/google | {credential} from GIS, returns profile and rotated CSRF token |
| GET /auth/me or /account | Current profile and cloudEnabled setting |
| PUT /account/storage | {enabled: true or false} changes permission to make online saves |
| POST /auth/logout or /auth/logout-all | Revoke this session or the account's session generation |
| GET /projects | Summaries including title, paperCount, id, revision and timestamps |
| POST /projects | {project} creates an online copy and returns the stored record |
| GET /projects/:id | Full record with project under data |
| PUT /projects/:id | {project, expectedRevision} returns the updated record |
| DELETE /projects/:id | {expectedRevision} deletes the matching version |
| GET /account/export | Current profile plus versioned project records |
| DELETE /account | {confirmation:"DELETE"} requires sign-in within five minutes |
| GET /backup | {projects:[…]} for this account |
| POST /backup/validate | {projects:[…]} checks a proposed transfer and returns titles and counts |
| POST /backup/import | {projects:[…], confirm:true} atomically creates new copies and returns summaries |

```powershell
Invoke-RestMethod http://localhost:3000/api/v1/health
Invoke-RestMethod http://localhost:3000/api/v1/config
```

For example, the browser sends `PUT /api/v1/projects/<online-id>` with the complete validated project and the revision recorded at the last successful save. A 409 REVISION_CONFLICT preserves both versions. A missing or foreign ID returns 404. A 401 requires sign-in, 403 indicates origin/CSRF/storage permission, 413 indicates size limits, 422 indicates invalid data, 429 calls for waiting and 503 means the service or storage is unavailable. A malformed JSON request yields 400. A successful create/import returns 201. Source code in backend/src/routes.ts defines all interfaces.
