# Manuscript recovery checks

Run from the application directory with Node 24, installed dependencies and Playwright Chromium. Leave port 4173 free for the production preview.

```sh
npm test
npm run build
ATLAS_OFFLINE_PREVIEW=1 npx playwright test manuscript-versions
```

The large-project test checks the 2,000-paper library limit, a 20,000-character draft section, backup integrity and restoration into a separate project. The production preview test waits for the service worker, edits offline, reloads offline, compares drafts across viewport changes and restores the saved version. The development server has no service worker, so the ordinary browser suite reconnects before reload.

## Physical Android check

Use a dedicated test profile and synthetic data. Record device model, OS, Chrome version, commit, available storage and results. Keep screenshots of the comparison and restored draft. Do not include real project data.

1. Run `npm run build` and `npm run preview`. With one authorized test phone connected over USB, run `adb reverse tcp:4173 tcp:4173`. Open `http://127.0.0.1:4173/` in Chrome. Allow the app to load and reload once online.
2. Create a manuscript, type “First draft” in the introduction and insert a citation from a test reference. Save a version named “Before review”. Wait for the saved status.
3. Change the text to “Second draft”. Rotate while the keyboard is visible, dismiss it and open Manuscript versions. Check the text, citation and controls in portrait and short landscape. There should be no horizontal page scroll or obscured actions.
4. Disconnect USB and enable airplane mode. Change the draft again. Wait for the saved status, close the tab and reopen the same URL offline. Check that the latest edit remains and the comparison still shows the first draft.
5. Restore as a new project. Verify the original citation opens, the original project still contains the offline edit, and removing a version requires confirmation. Cancel once to check the version survives.
6. Reconnect, export a backup, import as new copies, and check the saved version again. Remove the temporary port mapping with `adb reverse --remove tcp:4173` if still present.

Repeat on a small screen and with larger system text. Record failures separately for keyboard, rotation, offline launch and storage recovery.
