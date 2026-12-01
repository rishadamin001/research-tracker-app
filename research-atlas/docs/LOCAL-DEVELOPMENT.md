# Run Research Atlas on Windows

Use Node 24 and an ordinary PowerShell terminal. From the repository root run:

```powershell
cd research-atlas
npm.cmd ci
npm.cmd ci --prefix backend
npm.cmd run dev:fullstack
```

Open http://localhost:5174. Visit http://localhost:3000/api/v1/health to check the API. The default response is `{"data":{"status":"ok"}}`. The app works locally even while the account server is unavailable. Stop both processes with Ctrl+C.

For separate terminals, run `npm.cmd run dev` in research-atlas and `npm.cmd run dev` in research-atlas/backend. The frontend-only workflow still needs just the first installation and frontend command. The Vite proxy sends /api/v1 traffic to loopback port 3000. Use localhost consistently, since browser storage and cookies depend on the origin. The legacy root-level server runs a different application.

For local account testing, complete [Google setup](GOOGLE-AUTH-SETUP.md). A settings change requires restarting the affected process. If the frontend cannot connect, check the health URL, the backend console and port 3000. If port 5174 is occupied, stop your earlier dev server. To change ports deliberately, update the Vite proxy, APP_ORIGIN and the OAuth client's registered origin together. A 403 on a write can mean an expired CSRF value or a different origin. Reopen the account dialog and check the URL.

If startup reports a storage error, check that DATA_DIR is a dedicated private directory outside the checkout and writable by your Windows account. See [crash recovery](JSON-STORAGE.md) for the single-process lock. Never share a private runtime folder between servers. Use a different browser profile to test as a different person on the same device.
