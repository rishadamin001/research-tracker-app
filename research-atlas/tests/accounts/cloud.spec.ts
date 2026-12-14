import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { downloadLocalProjects, prepareResearch } from './research-journey';

test('explicit migration, revision conflict, restore, account export and account switch', async ({
  page,
  browser,
  baseURL,
}, info) => {
  test.setTimeout(160000);
  const name = 'Device project ' + info.project.name;
  let account = 'Ada';
  await page.route('https://accounts.google.com/gsi/client', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: "window.google={accounts:{id:{initialize(options){this.settings=options},renderButton(el){const b=document.createElement('button');b.textContent='Sign in with Google';b.onclick=()=>this.settings.callback({credential:window.fixtureAccount+'.'+this.settings.nonce});el.append(b)}}}}",
    }),
  );
  await page.goto('/');
  await openProjectDialog(page);
  await page.getByLabel('Working title').fill(name);
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  const source = await prepareResearch(page);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  const panel = page.getByRole('dialog');
  await expect(panel.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('before-sign-in.png') });
  const login = async () => {
    await page.evaluate((n) => Object.assign(window, { fixtureAccount: n }), account);
    await panel.getByRole('button', { name: 'Sign in with Google' }).click();
    await expect(panel.getByText(account + '@example.test', { exact: false })).toBeVisible();
  };
  await login();
  const previous = await page.request.get('/api/v1/projects');
  expect((await previous.json()).data.filter((p: { title: string }) => p.title === name)).toEqual([]);
  const enable = panel.getByRole('button', { name: 'Enable online storage' });
  if (await enable.count()) await enable.click();
  await panel.getByText('Would you like to back up your local projects online?').click();
  await panel.getByLabel(name, { exact: false }).check();
  await panel.getByRole('button', { name: 'Review selected projects' }).click();
  await expect(panel.getByRole('button', { name: 'Upload as new copies' })).toBeDisabled();
  await panel.getByLabel('I agree to send').check();
  await panel.getByRole('button', { name: 'Upload as new copies' }).click();
  await expect(panel.getByText(/Saved online and verified/)).toBeVisible();
  const row = panel.getByRole('listitem').filter({ has: page.getByText(name, { exact: true }) });
  await expect(row).toContainText('Revision 1');
  await expect(row.getByText('Matches the last verified online save.')).toBeVisible();
  await page.screenshot({ path: info.outputPath('after-upload.png') });
  const a11y = await new AxeBuilder({ page })
    .include('dialog[open]')
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze();
  expect(a11y.violations).toEqual([]);
  const listed = (await (await page.request.get('/api/v1/projects')).json()).data.find(
    (r: { title: string }) => r.title === name,
  );
  const path = '/api/v1/projects/' + listed.id;
  const record = (await (await page.request.get(path)).json()).data;
  expect(record.data).toEqual(source);
  await page.route('**' + path, (route) =>
    route.request().method() === 'PUT' ? route.abort() : route.continue(),
  );
  await row.getByRole('button', { name: 'Save local edits online' }).click();
  await expect(panel.getByText(/server could not confirm the change/)).toBeVisible();
  expect((await (await page.request.get(path)).json()).data.revision).toBe(1);
  await page.unroute('**' + path);
  const fresh = await browser.newContext({
    baseURL,
    storageState: { cookies: await page.context().cookies(), origins: [] },
  });
  try {
    const recovered = await fresh.newPage();
    await recovered.addInitScript(() => {
      localStorage.setItem('atlas-tutorial-activation-v1', 'seen');
      localStorage.setItem('atlas-onboarding-v2', '{"status":"skipped","step":0}');
    });
    await recovered.goto('/#preferences');
    await recovered.getByRole('button', { name: 'Manage account' }).click();
    const online = recovered
      .getByRole('listitem')
      .filter({ has: recovered.getByText(name, { exact: true }) });
    await online.getByRole('button', { name: 'Restore as a new local copy' }).click();
    await expect(recovered.getByText(/Restored as a new local project/)).toBeVisible();
    await recovered.getByRole('button', { name: 'Close Your account' }).click();
    const [copy] = await downloadLocalProjects(recovered);
    expect(copy.id).not.toBe(source.id);
    expect({ ...copy, id: source.id, title: source.title }).toEqual(source);
  } finally {
    await fresh.close();
  }
  const challenge = (await (await page.request.get('/api/v1/auth/csrf')).json()).data;
  const otherWrite = await page.request.put(path, {
    headers: { origin: 'http://127.0.0.1:5814', 'x-atlas-csrf': challenge.csrf },
    data: { project: {...record.data, topic: "Updated from another device"}, expectedRevision: 1 },
  });
  expect(otherWrite.status()).toBe(200);
  await row.getByRole('button', { name: 'Save local edits online' }).click();
  await expect(panel.getByRole('button', { name: 'Review local edits as a separate copy' })).toBeVisible();
  await row.getByRole('button', {name:/Check updates for/}).click();
  await row.getByRole('button', {name:'Apply online revision 2'}).click();
  await expect(row.getByText('Matches the last verified online save.')).toBeVisible();
  await row.getByRole('button', { name: 'Restore as a new local copy' }).click();
  await expect(panel.getByText(/Restored as a new local project/)).toBeVisible();
  const downloading = page.waitForEvent('download');
  await panel.getByRole('button', { name: 'Export my account data' }).click();
  expect((await downloading).suggestedFilename()).toBe('research-atlas-account.json');
  await panel.getByRole('button', { name: 'Sign out', exact: true }).click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  account = 'Lin';
  await login();
  await expect(panel.getByText('No online projects yet.')).toBeVisible();
  expect((await page.request.get(path)).status()).toBe(404);
  await page.context().clearCookies();
  await panel.getByRole('button', { name: 'Refresh online list' }).click();
  await expect(panel.getByText(/Your session expired/)).toBeVisible();
  await expect(panel.getByText('Lin@example.test', { exact: false })).toHaveCount(0);
});

test('unavailable backend keeps guest project creation available', async ({ page }) => {
  await page.route('**/api/v1/**', (r) => r.abort());
  await page.goto('/#preferences');
  await page.getByRole('button', { name: 'Manage account' }).click();
  await expect(page.getByRole('dialog')).toContainText('Online accounts are unavailable');
  await page.getByRole('button', { name: 'Continue without an account' }).click();
  await openProjectDialog(page);
  await expect(page.getByLabel('Working title')).toBeVisible();
});
import { openProjectDialog } from '../mobile-controls';
