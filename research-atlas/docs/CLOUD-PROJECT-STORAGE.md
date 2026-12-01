# Save or recover a project online

1. Work locally as usual. Sign-in and online storage are optional. To keep a separately encrypted copy, use My projects and download a portable encrypted backup.
2. In the account dialog enable online storage. Expand the backup question, choose projects, and review their titles and counts. Confirming sends the full projects, including private notes and drafts, to this Atlas server.
3. Atlas checks the returned records against the selected projects. On this device it remembers the online record ID, revision and a SHA-256 fingerprint under your account. The fingerprint lets Atlas identify local edits since the last transfer. Local projects remain in IndexedDB.
4. Use **Save local edits online** after editing a linked project. A stale revision produces a conflict. Restore the newer server copy separately or review your local edits and save them as another online project.
5. **Restore as a new local copy** gives the project a fresh local ID. Anyone using that browser profile can open device copies after sign-out. Use separate browser profiles on shared computers. Closing the dialog clears its in-memory online list.
6. When a connection fails, keep editing locally and download a portable backup if needed. Refresh the online list before repeating a transfer whose result was uncertain. Atlas does not retry writes automatically.
7. Export account data downloads a readable JSON file. Account deletion requires recent sign-in and typing DELETE. It removes the active server profile, projects and immediate project recovery copy. Independently downloaded files and operator-managed offline backups follow their own retention schedules.
