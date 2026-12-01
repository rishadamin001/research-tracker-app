# Hosting the optional account service

**Current free configuration:** serve the local-first app on the existing GitHub Pages site. Run the account service on your own computer for testing. Neither option needs a new subscription. No hosting purchase or public account deployment is part of this milestone.

| Option | Persistence, operations and costs |
| --- | --- |
| GitHub Pages | Serves static files with HTTPS. Use the ordinary account-disabled build. Express, sessions and a writable server disk need a separate environment. [Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) |
| Existing Cloudflare Worker | Keep the scholarly gateway. Worker filesystem support uses a virtual filesystem and temporary writes. A persistent implementation would require a different storage adapter and deployment design. [Workers filesystem](https://developers.cloudflare.com/workers/runtime-apis/nodejs/fs/) |
| Hostinger VPS | The US KVM 1 listing showed 50 GB NVMe and weekly backups, $155.76 upfront for 24 months ($6.49/month), then $11.99/month on renewal for the same term. A single VPS can host Node, the static app and an HTTPS reverse proxy. The operator maintains patches, TLS, restarts, backups and restore drills. [VPS plans](https://www.hostinger.com/vps-hosting) |
| Hostinger managed Node | The US Node page listed a 50 GB Unlimited plan with managed SSL and daily backups, $133.92 for 48 months ($2.79/month) then $16.99/month for the same term. Before considering it, obtain written confirmation of a private writable directory retained across redeploys, one running instance, Node 24, restart hooks and proxy behavior. Space in the plan alone does not establish those properties. [Node hosting](https://www.hostinger.com/nodejs-hosting) |
| Render | The free web service has an ephemeral filesystem. A paid service and separately billed persistent disk are required for this design. Disks attach to one instance, persist only below the mount path, and affect availability during deploys. Render manages TLS and periodic snapshots. Check the current compute, storage and bandwidth prices before making a decision. [Persistent disks](https://render.com/docs/disks) · [Pricing](https://render.com/pricing) |

These US plan examples are a dated comparison (30 November 2026). Local tax, term, currency and renewal offers can change.

## Future operator deployment

Use a single process and a persistent private local disk. Build the frontend with VITE_ACCOUNT_FEATURES_ENABLED=true only for the approved account-enabled host. Run npm ci in both active package directories, run tests, then npm run build in research-atlas. Serve only the out directory as static content. Apply the generated _headers values in the web server. On the same origin, route /api/v1/ to the loopback Express listener and disable caching for that prefix. The proxy must overwrite forwarded headers and set X-Forwarded-Proto to https. Use the account-enabled CSP and configure Cross-Origin-Opener-Policy: same-origin-allow-popups where the Google popup requires it.

Set NODE_ENV=production, APP_ORIGIN to the exact HTTPS origin, configure the Google client and a separate strong server secret, and set DATA_DIR to a persistent directory outside the deployment. Run npm start in backend under a service manager which allows graceful shutdown. Prevent internet access to the backend port. Atlas trusts a loopback proxy in production. A host that mandates an externally bound port or a non-loopback trusted proxy requires deployment-specific changes and review first.

Before release, stop/start and redeploy against synthetic data, restore an independent encrypted backup, verify previous session revocation, and test real Google sign-in, logout and recovery on desktop and Android. Define backup retention, deletion and incident ownership. Public accounts require separate owner approval.

### Hostinger VPS configuration example

This example assumes a future Linux VPS, Node 24, one dedicated service user named `atlas`, and an HTTPS reverse proxy on the same machine. Replace `atlas.example.org` with the approved hostname. Keep the checkout under `/srv/research-atlas` and use `/srv/research-atlas/research-atlas/out` as the **only** document root. Install locked dependencies in both package directories. Build from `research-atlas` with `VITE_ACCOUNT_FEATURES_ENABLED=true npm run build`. Do not reuse this account-enabled output for GitHub Pages.

Keep runtime settings in `/etc/research-atlas.env` (root-owned, mode 0600). Use the following names and supply real values privately before startup.

```dotenv
NODE_ENV=production
HOST=127.0.0.1
PORT=3000
APP_ORIGIN=https://atlas.example.org
CLOUD_STORAGE_ENABLED=true
DATA_DIR=/var/lib/research-atlas
GOOGLE_CLIENT_ID=
SESSION_SECRET=
```

Use the absolute Node 24 executable path on the host for `ExecStart`. Example systemd service settings follow.

```ini
[Unit]
Description=Research Atlas account service
After=network.target

[Service]
User=atlas
Group=atlas
WorkingDirectory=/srv/research-atlas/research-atlas/backend
EnvironmentFile=/etc/research-atlas.env
ExecStart=/usr/bin/node --import tsx src/server.ts
StateDirectory=research-atlas
StateDirectoryMode=0700
UMask=0077
Restart=on-failure
NoNewPrivileges=true
ProtectSystem=strict

[Install]
WantedBy=multi-user.target
```

In the TLS virtual host, serve the static root above and proxy only `/api/v1/` to `http://127.0.0.1:3000`, preserving the request URI. Set `Host` to the approved hostname, overwrite `X-Forwarded-For` with the remote address and `X-Forwarded-Proto` with `https`. Configure the body size limit to accommodate the API's project uploads. Apply the built CSP and headers described above. Register the exact HTTPS origin in Google Auth Platform. Before directing users to the domain, verify the health endpoint, the Secure and HttpOnly session cookie, a synthetic project's restore after redeploy, and that the private data directory is unreachable over HTTP.
