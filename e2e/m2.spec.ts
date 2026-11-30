import { expect, test, type Page } from '@playwright/test';

function iso(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Seeds IndexedDB directly (after the app has created the schema). */
async function seed(page: Page, prefs: object, logs: object[]) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Welcome to Petalli' })).toBeVisible();
  await page.evaluate(
    async ({ prefs, logs }) => {
      const db = await new Promise<IDBDatabase>((res, rej) => {
        const r = indexedDB.open('floue');
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      const tx = db.transaction(['prefs', 'dailyLogs'], 'readwrite');
      tx.objectStore('prefs').put(prefs);
      for (const l of logs) tx.objectStore('dailyLogs').put(l);
      await new Promise((res) => (tx.oncomplete = res));
      db.close();
    },
    { prefs, logs },
  );
  await page.reload();
}

test('calendar, peek card, garden and customisation', async ({ page }, info) => {
  const logs = [95, 64, 32, 3].flatMap((back) =>
    [0, 1, 2, 3].map((i) => ({ date: iso(back - i), flow: i < 2 ? 'medium' : 'light', updatedAt: 0, rev: 1 })),
  );
  await seed(
    page,
    {
      id: 'prefs',
      onboarded: true,
      locale: 'en',
      weekStart: 'locale',
      mascot: { kind: 'ladybug', headwear: 'crown', name: 'Rosie' },
      palette: 'garden',
      phaseColors: { menstruation: '#f4a6bd', follicular: '#a8dcb0', ovulation: '#ffc39a', luteal: '#c9b8ec', late: '#dfe3ea' },
      reducedMotion: 'on',
      updatedAt: 0,
    },
    logs,
  );

  await expect(page.getByTestId('greeting')).toContainText('Rosie');
  await page.screenshot({ path: info.outputPath('10-today.png'), fullPage: true });

  await page.getByRole('button', { name: /^Day 2,/ }).click();
  await expect(page.getByRole('dialog')).toContainText('Flow: Medium');
  await page.screenshot({ path: info.outputPath('11-peek.png') });
  await page.keyboard.press('Escape');

  await page.getByRole('link', { name: 'Calendar' }).click();
  await expect(page.getByRole('heading', { name: 'Your garden' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Show cycle starting/ })).toHaveCount(3);
  await page.screenshot({ path: info.outputPath('12-calendar.png'), fullPage: true });

  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Sunset' }).click();
  await page.getByRole('button', { name: 'Sport sunglasses' }).click();
  await page.screenshot({ path: info.outputPath('13-settings.png'), fullPage: true });

  await page.getByRole('link', { name: 'Today' }).click();
  await page.screenshot({ path: info.outputPath('14-today-sunset.png') });
});
