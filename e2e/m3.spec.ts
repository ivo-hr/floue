import { expect, test } from '@playwright/test';
import { finishOnboarding } from './helpers';
import { readFile } from 'node:fs/promises';

function isoDaysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

test('full day sheet, quick log and export', async ({ page }, info) => {
  await page.goto('/');
  await page.getByRole('button', { name: "Let's begin" }).click();
  await page.getByLabel('When did your last period start?').fill(isoDaysAgo(8));
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await finishOnboarding(page);

  await page.getByRole('button', { name: 'Log today' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('button', { name: 'Bloating' }).click();
  await sheet.getByRole('button', { name: 'Calm' }).click();
  await sheet.getByRole('button', { name: 'Happy' }).click();
  await sheet.getByRole('button', { name: 'Discharge' }).click();
  await sheet.getByRole('button', { name: 'Watery' }).click();
  await sheet.getByRole('button', { name: 'Normal' }).click();
  await page.screenshot({ path: info.outputPath('20-sheet-top.png') });

  await sheet.getByText('More').click();
  await sheet.getByRole('group', { name: 'Basal temperature' }).getByRole('button', { name: '+ Set' }).click();
  await sheet.getByLabel('Add a medication').fill('Iron');
  await sheet.getByLabel('Add a medication').press('Enter');
  await sheet.getByRole('textbox', { name: 'Notes' }).fill('Long walk in the park');
  await sheet.getByRole('group', { name: 'Notes' }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('21-sheet-more.png') });
  await page.keyboard.press('Escape');

  await expect(page.getByTestId('quick-log')).toContainText('Bloating');
  await page.screenshot({ path: info.outputPath('22-today-quick.png'), fullPage: true });

  // Peek shows the summary after reload (persisted offline).
  await page.reload();
  await page.getByRole('button', { name: /^Day 9,/ }).click();
  await expect(page.getByRole('dialog')).toContainText('Long walk');

  await page.getByRole('link', { name: 'Settings' }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download spreadsheet (CSV)' }).click(),
  ]);
  const csv = await readFile((await download.path())!, 'utf-8');
  expect(csv).toContain('date,period_start,flow');
  expect(csv).toContain('bloating');
  expect(csv).toContain('Long walk in the park');
});
