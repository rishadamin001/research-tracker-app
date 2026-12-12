import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('conference planner exports the selected deadline and keeps edited events', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-06T12:00:00Z'));
  await page.goto('/#conferences');
  const listing = page.getByRole('article').filter({ hasText: 'Climate and Disaster Risk Management' });
  await expect(listing).toBeVisible();
  await listing.getByText('Add to calendar', { exact: true }).click();
  await listing.getByLabel('Which date do you want to save?').selectOption('deadline-2026-11-10-0');
  const url = await listing.getByRole('link', { name: 'Open Google Calendar' }).getAttribute('href');
  expect(new URL(url!).searchParams.get('dates')).toBe('20261110/20261111');
  const download = page.waitForEvent('download');
  await listing.getByLabel('Reminder for .ics files').selectOption('3');
  await listing.getByRole('button', { name: 'Download .ics' }).click();
  const file = await readFile((await (await download).path())!, 'utf8');
  expect(file).toContain('DTSTART;VALUE=DATE:20261110\r\nDTEND;VALUE=DATE:20261111');
  expect(file).toContain('TRIGGER:-P3D');
  await listing.getByRole('button', { name: 'Save to tracker' }).click();
  await expect(listing.getByRole('button', { name: 'Saved', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'My tracker (1)' }).click();
  await page.getByRole('button', { name: 'Edit tracker entry' }).click();
  await page.getByLabel('Private tracker notes').fill('Prepare questions about flood resilience.');
  await page.getByRole('button', { name: 'Save event' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'My tracker (1)' }).click();
  await expect(page.getByText('Prepare questions about flood resilience.')).toBeVisible();
  await page.clock.setFixedTime(new Date('2027-01-01T12:00:00Z'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(listing).toHaveCount(0);
  await page.getByText('Dates and deadlines', { exact: true }).click();
  await page.getByLabel('Show past events').check();
  await expect(listing).toBeVisible();
  await expect(listing.getByText('Ended', { exact: true })).toBeVisible();
});

test('conference discovery paginates, combines filters and resets at narrow widths', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-03T12:00:00Z'));
  await page.goto('/#conferences');
  await expect(page.locator('.conference-card')).toHaveCount(12);
  await page.getByRole('button', { name: 'Load more conferences' }).click();
  await expect(page.locator('.conference-card')).toHaveCount(24);
  await page.getByLabel('Country', { exact: true }).selectOption('BD');
  await page.getByLabel('Discipline', { exact: true }).selectOption('Engineering and technology');
  await page.getByLabel('Event format', { exact: true }).selectOption('hybrid');
  await page.getByLabel('Search curated conferences').fill('dhaka electrical');
  await expect(page.locator('.conference-card')).toHaveCount(1);
  await expect(page.getByRole('heading', { name: /ICEEICT 2027/ })).toBeVisible();
  const dates = page.getByText('Dates and deadlines', { exact: true });
  await dates.focus();
  await page.keyboard.press('Enter');
  await page.getByLabel('Submission open').check();
  await expect(page.locator('.conference-card')).toHaveCount(0);
  await page.getByRole('button', { name: 'Reset filters', exact: true }).click();
  await expect(page.locator('.conference-card')).toHaveCount(12);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('an empty curated search clearly leads to official directory discovery without inventing conference matches', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-09T06:00:00Z'));
  await page.goto('/#conferences');
  await page.getByRole('button', { name: 'International', exact: true }).click();
  await expect(page.getByText(/curated international events in the catalogue/)).toBeVisible();
  await page.getByLabel('Search curated conferences', { exact: true }).fill('impossible-topic-123');
  await expect(page.getByText(/No matches in our curated list with these filters/)).toBeVisible();
  await expect(page.getByText(/This does not mean no conferences exist/)).toBeVisible();
  await page.getByRole('button', { name: 'Discover beyond this list', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Discover directories', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Where will the event be held?', { exact: true })).toHaveValue('international');
  await expect(page.getByText(/does not retrieve live event records/)).toBeVisible();
  await page.getByLabel('Topic or keywords', { exact: true }).fill('public health & climate');
  await page.getByText('Optional dates, place and organizer', { exact: true }).click();
  await page.getByLabel('Country, city or online format', { exact: true }).fill('Online');
  await page.getByLabel('Organizer or society', { exact: true }).fill('WHO');
  await page.getByLabel('Earliest conference date', { exact: true }).fill('2027-01-01');
  await page.getByLabel('Latest conference date', { exact: true }).fill('2026-12-31');
  await expect(page.getByRole('alert')).toContainText('on or after');
  await expect(page.getByRole('button', { name: 'Copy search brief', exact: true })).toBeDisabled();
  await page.getByLabel('Latest conference date', { exact: true }).fill('2027-12-31');
  await expect(page.getByRole('alert')).toHaveCount(0);
  const brief = page.getByLabel('Conference directory search brief', { exact: true });
  await expect(brief).toHaveValue(/public health & climate[\s\S]*Online[\s\S]*WHO[\s\S]*2027-01-01[\s\S]*2027-12-31/);
  await page.getByLabel('Show directory organization', { exact: true }).selectOption('who');
  const directories = page.getByRole('region', { name: 'Discover conference directories', exact: true });
  await expect(directories.locator('.conference-directory-card')).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'Open WHO Events', exact: true })).toHaveAttribute('href', 'https://www.who.int/news-room/events');
  await expect(page.getByText(/source catalog, not a count of conferences or matches/)).toBeVisible();
  await page.getByText('Broader alert sites · unverified leads', { exact: true }).click();
  await expect(page.getByText(/not organizer-verified Atlas records/)).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).include('.conference-discovery').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations.map(item => ({ id: item.id, targets: item.nodes.map(node => node.target) }))).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('a directory lead is explicitly personal and remains editable after reload', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-09T06:00:00Z'));
  await page.goto('/#conferences');
  await page.getByRole('button', { name: 'Discover directories', exact: true }).click();
  await page.getByRole('button', { name: 'Add a lead to My tracker', exact: true }).click();
  await expect(page.getByText(/will not be marked as verified by Atlas/)).toBeVisible();
  await page.getByLabel('Conference name', { exact: true }).fill('Public health lead — synthetic fixture');
  await page.getByLabel('Event website', { exact: true }).fill('https://example.org/conference-fixture');
  await page.getByLabel('Private tracker notes', { exact: true }).fill('Verify the organizer before using this lead.');
  await page.getByRole('button', { name: 'Save event', exact: true }).click();
  await expect(page.getByText('Personal tracker entry · details not checked by Atlas', { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'My tracker (1)', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Public health lead — synthetic fixture', exact: true })).toBeVisible();
  await expect(page.getByText('Personal tracker entry · details not checked by Atlas', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Edit tracker entry', exact: true }).click();
  await expect(page.getByLabel('Private tracker notes', { exact: true })).toHaveValue('Verify the organizer before using this lead.');
});

test('a conference review keeps evidence and open checks, and confirms removal', async ({ page }) => {
  await page.goto('/#conferences');
  await page.getByRole('button', { name: 'My tracker (0)' }).click();
  await page.getByRole('button', { name: 'Add my event' }).click();
  await page.getByLabel('Conference name', { exact: true }).fill('Synthetic review practice');
  await page.getByText('Check this conference before submitting').click();
  await page.getByLabel('Fees and refund policy').fill('Test note: refunded until March, according to the organizer’s policy.');
  await page.getByRole('button', { name: 'Save event' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'My tracker (1)' }).click();
  await page.getByText('Your conference checks').click();
  await expect(page.getByText('Test note: refunded until March', { exact: false })).toBeVisible();
  await expect(page.getByText('Still to check', { exact: true })).toHaveCount(6);
  await page.getByRole('button', { name: 'Edit tracker entry' }).click();
  const remove = page.getByRole('button', { name: 'Remove from tracker' });
  await remove.click();
  await expect(page.getByRole('button', { name: 'Keep event' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(remove).toBeFocused();
  await remove.click();
  const confirm = page.getByRole('button', { name: 'Remove event', exact: true });
  const contrast = await confirm.evaluate(button => {
    function luminance(color: string) {
      const rgb = color.match(/[\d.]+/g)!.slice(0, 3).map(channel => Number(channel) / 255)
        .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
      return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
    }
    const style = getComputedStyle(button);
    const foreground = luminance(style.color);
    const background = luminance(style.backgroundColor);
    return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
  });
  expect(contrast).toBeGreaterThanOrEqual(4.5);
  await confirm.click();
  await expect(page.getByRole('button', { name: 'My tracker (0)' })).toBeVisible();
});

test('an edit in another tab or damaged data cannot be replaced with a stale tracker', async ({ page }) => {
  const key = 'research-atlas-conference-tracker-v1';
  await page.goto('/#conferences');
  await page.getByRole('button', { name: 'My tracker (0)' }).click();
  await page.getByRole('button', { name: 'Add my event' }).click();
  await page.getByLabel('Conference name', { exact: true }).fill('Synthetic unsaved entry');
  await page.evaluate(key => localStorage.setItem(key, 'unreadable sample'), key);
  await page.getByRole('button', { name: 'Save event' }).click();
  await expect(page.getByText(/Copy your edits and reload/)).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'My tracker (0)' }).click();
  await expect(page.getByRole('alert')).toContainText('could not read your saved tracker');
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe('unreadable sample');
});
