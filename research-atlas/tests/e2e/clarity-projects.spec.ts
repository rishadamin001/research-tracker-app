import { expect, test, type Locator, type Page } from '@playwright/test';
import { createBackup } from '../../src/lib/backup';
import { createProject, paperSchema } from '../../src/lib/model';
import type { WorkspaceSnapshot, WorkspaceState } from '../../src/lib/storage';
import { deleteProjectFromList, showBackups, showRecovery } from '../mobile-controls';

test.use({ reducedMotion: 'reduce' });

const first = 'Student experiences (imported)';
const second = 'Campus services (imported)';
const button = (scope: Page | Locator, name: string) => scope.getByRole('button', { name, exact: true });
const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });
const card = (page: Page, name: string) => page.getByRole('article').filter({ has: heading(page, name) });
const home = (page: Page) => page.locator('.clarity-start');
const removal = (page: Page) => page.getByRole('dialog', { name: 'Delete project?', exact: true });
const deleted = (page: Page) => page.getByRole('status').filter({ hasText: 'Project deleted.' });

// Scope every read to this test's disposable Playwright context. All edits go through the UI.
async function stored(page: Page) {
  return page.evaluate(() => new Promise<{
    workspace: WorkspaceState; snapshots: WorkspaceSnapshot[]; active: string | null;
  }>((resolve, reject) => {
    const open = indexedDB.open('research-atlas', 1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result, tx = db.transaction('workspace', 'readonly'), store = tx.objectStore('workspace');
      const workspace = store.get('projects'), snapshots = store.get('snapshots');
      tx.oncomplete = () => {
        db.close();
        resolve({ workspace: workspace.result, snapshots: snapshots.result ?? [], active: sessionStorage.getItem('atlas-active') });
      };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }));
}

async function importFixture(page: Page, onlyOne = false) {
  const a = createProject('Student experiences'), b = createProject('Campus services');
  const paper = (id: string, doi: string) => paperSchema.parse({
    id, doi, title: 'Student survey ' + id, authors: 'Test Author', year: 2025,
    journal: 'Fixture Journal', source: 'Crossref', url: 'https://example.org', oa: null,
  });
  a.papers = [paper('shared', '10.1234/shared'), { ...paper('unique', '10.1234/unique'), notes: 'Project-only notes' }];
  b.papers = [{ ...paper('linked', 'https://doi.org/10.1234/SHARED'), notes: 'Other project notes' }];
  b.manuscript = 'Keep this draft';
  b.lessons = ['companion-search'];
  const savedAt = new Date().toISOString();
  const backup = await createBackup(onlyOne ? [a] : [a, b], { bookmarks: [
    { kind: 'researcher', id: 'A123', name: 'Sample scholar', affiliations: [], topics: [], savedAt },
    { kind: 'institution', openAlex: 'I123', name: 'Example university', savedAt },
  ] });
  await page.goto('./#projects');
  await expect(heading(page, 'My projects')).toBeVisible();
  await showBackups(page);
  await page.getByLabel('Import backup', { exact: true }).setInputFiles({
    name: 'project-fixture.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)),
  });
  await button(page, 'Import as new copies').click();
  await expect(heading(page, first)).toBeVisible();
  await expect(page.getByText('Saved on this device', { exact: true })).toBeAttached();
  return stored(page);
}

async function actions(page: Page, scope: Locator) {
  await button(scope, 'Project actions').click();
  const menu = page.getByRole('dialog', { name: 'Project actions', exact: true });
  await expect(menu).toBeVisible();
  return menu;
}

async function rename(page: Page, title: string) {
  await button(await actions(page, card(page, first)), 'Rename project').click();
  const dialog = page.getByRole('dialog', { name: 'Rename project', exact: true });
  const input = dialog.getByLabel('Project name', { exact: true });
  await expect(input).toBeFocused();
  await input.fill('   ');
  await expect(button(dialog, 'Save name')).toBeDisabled();
  await input.fill('  ' + title + '  ');
  await button(dialog, 'Save name').click();
  await expect(heading(page, title)).toBeVisible();
}

test('cancel from Home, rename by ID, and remove an inactive project without changing selection', async ({ page }, info) => {
  const before = await importFixture(page);
  await page.goto('./#overview');
  const menu = await actions(page, home(page));
  await expect(menu).toContainText(first);
  const capture = async (name: string) => {
    const dialog = page.locator('dialog[open]');
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    if (process.env.ATLAS_CAPTURE) await page.screenshot({
      path: process.env.ATLAS_CAPTURE + '/' + info.project.name + '-' + name + '.png', animations: 'disabled',
    });
  };
  await capture('project-actions');
  await button(menu, 'Delete project…').click();
  await expect(button(removal(page), 'Keep project')).toBeFocused();
  await capture('project-delete');
  await button(removal(page), 'Keep project').click();
  await expect(removal(page)).toHaveCount(0);
  expect(await stored(page)).toEqual(before);

  await page.goto('./#projects');
  await rename(page, 'Student life');
  await page.reload();
  await expect(heading(page, 'Student life')).toBeVisible();
  await deleteProjectFromList(page, second);
  const after = await stored(page);
  expect(after.active).toBe(before.workspace.projects[0].id);
  expect(after.workspace.projects).toEqual([expect.objectContaining({ id: after.active, title: 'Student life' })]);
  expect(after.workspace.revision).toBe(before.workspace.revision + 2);
  expect(after.snapshots.at(-1)?.projects[0].title).toBe('Student life');
});

test('offline active deletion commits once and restores the exact pre-delete workspace from recovery', async ({ page, context }) => {
  const before = await importFixture(page), [a, b] = before.workspace.projects;
  const cached = process.env.ATLAS_OFFLINE_PREVIEW === '1';
  if (cached) await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.goto('./#overview');
  await button(await actions(page, home(page)), 'Delete project…').click();
  await context.setOffline(true);
  // Two submissions before the next render exercise the synchronous submit lock.
  await removal(page).locator('form').evaluate((form: HTMLFormElement) => { form.requestSubmit(); form.requestSubmit(); });
  await expect(deleted(page)).toBeVisible();
  await expect(home(page)).toContainText(second);
  const after = await stored(page);
  expect(after.active).toBe(b.id);
  expect(after.workspace.revision).toBe(before.workspace.revision + 1);
  expect(after.workspace.projects).toEqual([b]);
  expect(after.workspace.bookmarks).toEqual(before.workspace.bookmarks);
  expect(after.workspace.retained).toEqual([expect.objectContaining({
    key: 'doi:10.1234/unique', paper: expect.objectContaining({ id: 'unique', notes: '' }),
  })]);
  expect(after.snapshots).toHaveLength(before.snapshots.length + 1);
  expect(after.snapshots.at(-1)).toMatchObject({
    revision: before.workspace.revision, projects: [a, b], bookmarks: before.workspace.bookmarks,
  });
  if (!cached) await context.setOffline(false);
  await page.reload();
  await expect(home(page)).toContainText(second);
  expect(await stored(page)).toEqual(after);
  await context.setOffline(false);
  await page.goto('./#projects');
  await showRecovery(page);
  await button(page, 'Review local snapshots').click();
  await button(page, 'Preview snapshot').first().click();
  await button(page, 'Restore this snapshot').click();
  await expect(heading(page, first)).toBeVisible();
  await page.reload();
  await expect(heading(page, second)).toBeVisible();
  const restored = await stored(page);
  expect(restored.workspace.projects).toEqual(before.workspace.projects);
  expect(restored.workspace.bookmarks).toEqual(before.workspace.bookmarks);
  expect(restored.workspace.retained ?? []).toEqual([]);
  expect(restored.snapshots.at(-1)?.reason).toBe('before-restore');
});

test('snapshot failure keeps the only project and retry returns to first-time Home', async ({ page }) => {
  const before = await importFixture(page, true);
  await button(await actions(page, card(page, first)), 'Delete project…').click();
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      if (key === 'snapshots') {
        IDBObjectStore.prototype.put = put;
        throw new DOMException('Fixture storage full', 'QuotaExceededError');
      }
      return put.call(this, value, key);
    };
  });
  const confirm = button(removal(page), 'Delete project');
  await confirm.click();
  await expect(removal(page).getByRole('alert')).toContainText('Nothing was removed');
  await expect(deleted(page)).toHaveCount(0);
  expect(await stored(page)).toEqual(before);
  await confirm.click();
  await expect(page).toHaveURL(/#overview$/);
  await expect(heading(page, 'Ready to start?')).toBeVisible();
  await expect(button(home(page), 'Project actions')).toHaveCount(0);
  const after = await stored(page);
  expect(after.workspace.projects).toHaveLength(0);
  expect(after.active).toBe('');
  await button(deleted(page), 'View recovery snapshots').click();
  await expect(button(page, 'Review local snapshots')).toBeVisible();
});

test('a stale confirmation cannot delete a newer revision even if cross-tab notifications are missed', async ({ page, context }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'BroadcastChannel', { value: undefined, configurable: true });
    window.addEventListener('storage', event => {
      if (event.key === 'atlas-workspace-revision') event.stopImmediatePropagation();
    }, true);
  });
  await importFixture(page);
  await button(await actions(page, card(page, first)), 'Delete project…').click();
  const other = await context.newPage();
  await other.goto('./#projects');
  await rename(other, 'Saved by the other tab');
  const winner = await stored(page);
  await button(removal(page), 'Delete project').click();
  await expect(removal(page).getByRole('alert')).toContainText('Another tab saved a newer workspace');
  await expect(deleted(page)).toHaveCount(0);
  expect(await stored(page)).toEqual(winner);
  await page.reload();
  await expect(heading(page, 'Saved by the other tab')).toBeVisible();
  await expect(heading(page, second)).toBeVisible();
});
