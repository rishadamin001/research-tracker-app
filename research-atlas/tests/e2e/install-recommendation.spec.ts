import { expect, test, type Page } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

async function installEvent(page: Page, outcome: 'accepted' | 'dismissed') {
  await page.evaluate(choice => {
    window.dispatchEvent(Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: async () => { document.body.dataset.installRequested = 'yes'; },
      userChoice: Promise.resolve({ outcome: choice }),
    }));
  }, outcome);
}

for (const outcome of ['accepted', 'dismissed', 'later'] as const) {
  test(`a new browser offers installation once after the welcome is dismissed: ${outcome}`, async ({ page }) => {
    await page.goto('./#overview');
    const welcome = page.getByRole('dialog', { name: 'Welcome to Research Atlas' });
    const recommendation = page.getByRole('region', { name: 'Take Research Atlas with you' });
    await expect(welcome).toBeVisible();
    await installEvent(page, outcome === 'accepted' ? 'accepted' : 'dismissed');
    await expect(recommendation).toHaveCount(0);
    await welcome.getByRole('button', { name: 'Explore Freely' }).click();
    await expect(recommendation).toBeVisible();
    await recommendation.getByRole('button', { name: outcome === 'later' ? 'Maybe later' : 'Install app' }).click();
    await expect(recommendation).toHaveCount(0);
    if (outcome !== 'later') await expect(page.locator('body')).toHaveAttribute('data-install-requested', 'yes');
    await page.reload();
    await installEvent(page, 'accepted');
    await expect(recommendation).toHaveCount(0);
  });
}

for (const mode of ['unsupported', 'standalone', 'android wrapper'] as const) {
  test(`does not recommend installation in ${mode} mode`, async ({ page }) => {
    if (mode === 'standalone') await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
    if (mode === 'android wrapper') await page.addInitScript(() => Object.defineProperty(document, 'referrer', { value: 'android-app://com.researchatlas.devicecheck/' }));
    await page.goto('./#overview');
    await page.getByRole('dialog', { name: 'Welcome to Research Atlas' }).getByRole('button', { name: 'Explore Freely' }).click();
    if (mode !== 'unsupported') await installEvent(page, 'accepted');
    await expect(page.getByRole('region', { name: 'Take Research Atlas with you' })).toHaveCount(0);
  });
}
