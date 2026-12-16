import { expect, test } from '@playwright/test';
import { journeyOptions, isMobileLayout, navigateWorkspace } from '../mobile-controls';

test('Journey follows workspace navigation, resumes the same stage and can leave immersive mode', async ({ page }) => {
  await page.goto('/#overview');
  await openProjectDialog(page);
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Working title').fill('Navigation fixture');
  await dialog.getByRole('button', { name: 'Create project', exact: true }).click();
  await page.goto('/#primer');
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(page.locator('.journey-shell')).toHaveAttribute('data-immersive', 'false');
  await journeyOptions(page);
  await page.getByRole('button', { name: 'Immersive mode', exact: true }).click();
  await expect(page.locator('.journey-shell')).toHaveAttribute('data-immersive', 'true');
  await expect(navigation).toBeHidden();
  await journeyOptions(page);
  await page.getByRole('button', { name: 'Exit immersive mode' }).press('Enter');
  await page.getByRole('button', { name: /Computing & engineering/ }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  const custom = page.getByLabel('Your own answer');
  await custom.fill('Learning interfaces');
  await custom.blur();
  await navigateWorkspace(page, 'Home');
  await expect(page.getByRole('heading', { name: 'Start your research' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'What would you like to look at more closely?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove custom answer Learning interfaces', exact: true })).toBeVisible();
  await page.goForward();
  await expect(page.getByRole('button', { name: /Continue Research/ })).toContainText('Navigation fixture');
  await page.goBack();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'What would you like to look at more closely?' })).toBeVisible();
});

test('a failed Journey save guards the sidebar and Back until the user confirms', async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key === 'atlas-journey-v1') throw new DOMException('Testing a full storage area', 'QuotaExceededError');
      return original.call(this, key, value);
    };
  });
  await page.goto('/#overview');
  await startJourney(page);
  await page.getByLabel('Your own answer').fill('Keep this draft');
  if (isMobileLayout(page)) await page.getByRole('button', { name: 'Exit journey' }).click();
  else await navigateWorkspace(page, 'Home');
  const warning = page.getByRole('dialog', { name: 'Leave this draft?' });
  await expect(warning).toBeVisible();
  await warning.getByRole('button', { name: 'Keep this draft' }).click();
  const closeMenu = page.getByRole('button', { name: 'Close navigation' });
  if (await closeMenu.isVisible()) await closeMenu.click();
  await expect(page.getByLabel('Your own answer')).toHaveValue('Keep this draft');
  await page.goBack();
  await expect(warning).toBeVisible();
  await expect(page).toHaveURL(/#primer$/);
  await warning.getByRole('button', { name: 'Keep this draft' }).click();
  await page.goBack();
  await warning.getByRole('button', { name: 'Leave journey' }).click();
  await expect(page).toHaveURL(/#overview$/);
  await expect(page.getByRole('heading', { name: 'Start your research' })).toBeVisible();
});

test('Publish offers a practical choice and opens the existing tool at a shareable route', async ({ page }) => {
  await page.goto('/#publish-hub');
  await page.getByRole('button', { name: 'Costs', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'fee and waiver' })).toBeVisible();
  await page.getByRole('button', { name: /^Find a conference/ }).click();
  await page.getByRole('button', { name: 'Open Conference finder', exact: true }).click();
  await expect(page).toHaveURL(/#publish-hub\?tool=conferences$/);
  await expect(page.getByRole('heading', { name: 'Conference discovery' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Conference discovery' })).toBeVisible();
  await page.goBack();
  await expect(page.getByText('What would you like to do next?')).toBeVisible();
  await page.getByRole('button', { name: 'Journal Match', exact: true }).click();
  await expect(page).toHaveURL(/#publish-hub\?tool=match$/);
  const query = page.getByLabel('Query to send to OpenAlex');
  await expect(query).toHaveCount(0);
  await page.getByRole('button', { name: 'Enter details manually', exact: true }).press('Enter');
  await expect(query).toBeVisible();
  await query.fill('Campus study spaces');
  await expect(query).toHaveValue('Campus study spaces');
});
import { openProjectDialog } from '../mobile-controls';
import { startJourney } from '../mobile-controls';
