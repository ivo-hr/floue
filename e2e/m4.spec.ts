import { expect, test } from '@playwright/test';

function iso(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

test('evidence-backed ovulation estimate and prediction transparency', async ({ page }, info) => {
  // Current cycle started 17 days ago; 4 prior cycles of 29–30 days with LH positives 12 days before each start.
  const starts = [17, 46, 76, 105, 135];
  const logs: object[] = [];
  for (const s of starts) for (let i = 0; i < 4; i++) logs.push({ date: iso(s - i), flow: 'medium', updatedAt: 0, rev: 1 });
  for (const s of starts.slice(0, -1)) logs.push({ date: iso(s + 12), lhTest: 'positive', updatedAt: 0, rev: 1 });
  logs.push({ date: iso(1), lhTest: 'positive', updatedAt: 0, rev: 1 }); // this cycle's surge (day 17)

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Welcome to Petalli' })).toBeVisible();
  await page.evaluate(async (logs) => {
    const db = await new Promise<IDBDatabase>((res) => {
      const r = indexedDB.open('floue');
      r.onsuccess = () => res(r.result);
    });
    const tx = db.transaction(['prefs', 'dailyLogs'], 'readwrite');
    tx.objectStore('prefs').put({
      id: 'prefs', onboarded: true, locale: 'en', weekStart: 'locale', mascot: { kind: 'bee', glasses: true },
      palette: 'garden', reducedMotion: 'on', updatedAt: 0,
      phaseColors: { menstruation: '#f4a6bd', follicular: '#a8dcb0', ovulation: '#ffc39a', luteal: '#c9b8ec', late: '#dfe3ea' },
    });
    for (const l of logs) tx.objectStore('dailyLogs').put(l);
    await new Promise((r) => (tx.oncomplete = r));
    db.close();
  }, logs);
  await page.reload();

  await expect(page.getByTestId('evidence-basis')).toBeVisible();
  await expect(page.getByTestId('accuracy')).toBeVisible();
  await expect(page.getByTestId('evidence-sparkle').first()).toBeAttached();
  await page.screenshot({ path: info.outputPath('30-evidence-today.png'), fullPage: true });

  await page.getByRole('button', { name: /^Day 18,/ }).click();
  await expect(page.getByTestId('evidence-note')).toContainText('does not confirm ovulation');
  await page.screenshot({ path: info.outputPath('31-evidence-peek.png') });
});
