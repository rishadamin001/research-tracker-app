# How accounts fit into Atlas

```mermaid
flowchart LR
  Editor[Research editor] --> Local[(Browser IndexedDB)]
  Account[Account dialog] -->|User chooses Google sign-in| Google[Google Identity Services]
  Account -->|Same-origin JSON requests| API[Express /api/v1]
  API -->|Verify signed ID token| Verifier[Google authentication library]
  API --> Session[Private session store]
  API --> Store[ResearchStore]
  Store --> Files[(Private JSON and recovery files)]
```

Node runs the server outside the browser. Express dispatches requests, checks the request origin and session, and returns JSON. The local editor still writes through its original IndexedDB workflow. Opening Discover still uses its existing scholarly provider adapters and optional Cloudflare gateway.

AccountAccess owns authentication state. GoogleSignIn loads Google's rendered button when the dialog opens. The backend issues a one-use nonce tied to the browser session and checks Google's signature, audience, issuer, expiry, verified email and nonce. The stable Google subject maps to an internal UUID. A successful login rotates the session ID and CSRF token.

CloudWorkspace receives the current identity and the user's explicit selections. Its API client uses same-origin cookies, abort signals, a timeout and schema-checked responses. Authorization resolves the account from the session on each protected request. The optional expected-account header guards against a stale browser tab using a different session. The service worker only caches the app shell and its fingerprinted assets.

One Node process owns the private directory. ResearchStore isolates HTTP routes from disk operations. Both browser and server validate project content using the existing project schema. The root client and server directories contain the separate legacy application.
