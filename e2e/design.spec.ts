import { expect, test, type Page } from '@playwright/test';

function iso(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Two past cycles with flow, plus non-flow entries on days whose phase is estimated. */
async function seed(page: Page, theme?: 'dark') {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Welcome to Petalli' })).toBeVisible();
  await page.evaluate(
    async ({ days, theme }) => {
      const db = await new Promise<IDBDatabase>((res) => {
        const r = indexedDB.open('floue');
        r.onsuccess = () => res(r.result);
      });
      const tx = db.transaction(['prefs', 'dailyLogs'], 'readwrite');
      tx.objectStore('prefs').put({
        id: 'prefs', onboarded: true, locale: 'en', weekStart: 'locale', palette: 'floue', reducedMotion: 'on', updatedAt: 0,
        mascot: { kind: 'frog', headwear: 'beanie', scarf: true }, theme,
        phaseColors: { menstruation: '#f792b8', follicular: '#9fdcae', ovulation: '#fcc08f', luteal: '#b4b6f5', late: '#dfe3ea' },
      });
      const put = (date: string, patch: object) => tx.objectStore('dailyLogs').put({ date, updatedAt: 0, rev: 1, ...patch });
      for (const start of [days.c1, days.c2]) for (let i = 0; i < 4; i++) put(start[i]!, { flow: 'medium' });
      put(days.mood, { mood: ['happy'], energy: 'high' });
      put(days.sex, { sexualActivity: { protected: true } });
      await new Promise((r) => (tx.oncomplete = r));
      db.close();
    },
    {
      theme,
      days: {
        c1: [iso(38), iso(37), iso(36), iso(35)],
        c2: [iso(9), iso(8), iso(7), iso(6)],
        mood: iso(2),
        sex: iso(1),
      },
    },
  );
}

test('logged days fill their petals; estimated phases keep the dotted outline', async ({ page }, info) => {
  await seed(page);
  await page.goto('/');
  const filledDotted = page.locator('[data-source="estimated"] [data-testid="petal-shape"][data-filled="true"]');
  await expect(filledDotted).toHaveCount(2);
  await expect(page.locator('[data-source="observed"] [data-testid="petal-shape"][data-filled="true"]').first()).toBeVisible();
  await page.screenshot({ path: info.outputPath('60-today-light.png'), fullPage: true });
});

test('dark theme across the app', async ({ page }, info) => {
  await seed(page, 'dark');
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.screenshot({ path: info.outputPath('61-today-dark.png'), fullPage: true });
  await page.getByRole('link', { name: 'Calendar' }).click();
  await page.screenshot({ path: info.outputPath('62-calendar-dark.png'), fullPage: true });
  await page.getByRole('link', { name: 'Insights' }).click();
  await page.screenshot({ path: info.outputPath('63-insights-dark.png'), fullPage: true });
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.screenshot({ path: info.outputPath('64-settings-dark.png'), fullPage: true });
  await page.getByRole('link', { name: 'Today' }).click();
  await page.getByRole('button', { name: 'Log today' }).click();
  await page.screenshot({ path: info.outputPath('65-daysheet-dark.png') });
});

test('welcome screen offers Google sign-in (system dark)', async ({ page }, info) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Welcome to Petalli' })).toBeVisible();
  const signIn = page.getByRole('button', { name: 'Sign in with Google' });
  if (!(await signIn.isVisible())) test.skip(true, 'build without a cloud project');
  await page.screenshot({ path: info.outputPath('66-welcome-dark.png'), fullPage: true });
  await signIn.click();
  await expect(page.getByText(/not end-to-end encryption/)).toBeVisible();
});
