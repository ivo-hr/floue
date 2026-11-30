import { expect, test } from '@playwright/test';
import { finishOnboarding } from './helpers';

function isoDaysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

test('onboarding → flower → log today, persisted offline in IndexedDB', async ({ page }, info) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Welcome to Petalli' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('01-welcome.png') });

  await page.getByRole('button', { name: "Let's begin" }).click();
  await page.getByLabel('When did your last period start?').fill(isoDaysAgo(12));
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: '29–32 days' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.screenshot({ path: info.outputPath('02-mascot.png') });
  await page.getByRole('button', { name: 'Ladybug' }).click();
  await finishOnboarding(page, info.outputPath('03-sync-offer.png'));

  await expect(page.getByText('Day 13')).toBeVisible();
  await page.waitForTimeout(1500); // let petal/mascot animations settle
  await page.screenshot({ path: info.outputPath('03-flower.png'), fullPage: true });

  await page.getByRole('button', { name: 'Log today' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Medium' }).click();
  await page.screenshot({ path: info.outputPath('04-day-sheet.png') });
  await page.keyboard.press('Escape');

  // Logging bleeding 12 days after the last start begins a new cycle.
  await expect(page.getByText('Day 1', { exact: true })).toBeVisible();

  // Data survives a reload (local-first, no network).
  await page.reload();
  await expect(page.getByText('Day 1', { exact: true })).toBeVisible();

  await page.getByRole('link', { name: 'Settings' }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await page.reload(); // SPA deep link works
  await expect(page.getByRole('heading', { name: 'Language' })).toBeVisible();
});
