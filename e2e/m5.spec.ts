import { expect, test } from '@playwright/test';

function iso(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

test('insights: summary, petal-bar history, patterns, changes', async ({ page }, info) => {
  const lengths = [28, 29, 28, 27, 28, 33, 32, 34];
  const starts = [3];
  for (const l of [...lengths].reverse()) starts.unshift(starts[0]! + l);
  const logs: Record<string, object> = {};
  const put = (date: string, patch: object) => (logs[date] = { ...(logs[date] ?? {}), date, updatedAt: 0, rev: 1, ...patch });
  starts.forEach((s, i) => {
    for (let d = 0; d < 4; d++) put(iso(s - d), { flow: 'medium', ...(d < 2 && i >= 5 ? { physical: ['cramps'] } : {}) });
    if (i < starts.length - 1) put(iso(starts[i + 1]! + 2), { physical: ['headache'], mood: ['calm'] });
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Welcome to Petalli' })).toBeVisible();
  await page.evaluate(async (logs) => {
    const db = await new Promise<IDBDatabase>((res) => {
      const r = indexedDB.open('floue');
      r.onsuccess = () => res(r.result);
    });
    const tx = db.transaction(['prefs', 'dailyLogs'], 'readwrite');
    tx.objectStore('prefs').put({
      id: 'prefs', onboarded: true, locale: 'en', weekStart: 'locale', mascot: { kind: 'butterfly' },
      palette: 'garden', reducedMotion: 'on', updatedAt: 0,
      phaseColors: { menstruation: '#f4a6bd', follicular: '#a8dcb0', ovulation: '#ffc39a', luteal: '#c9b8ec', late: '#dfe3ea' },
    });
    for (const l of Object.values(logs)) tx.objectStore('dailyLogs').put(l);
    await new Promise((r) => (tx.oncomplete = r));
    db.close();
  }, logs);
  await page.goto('/insights');

  await expect(page.getByTestId('history-bar')).toHaveCount(8);
  await expect(page.getByTestId('insights-changes')).toBeVisible();
  await page.getByTestId('history-bar').nth(6).hover();
  await page.getByTestId('insights-patterns').getByText('Details').first().click();
  await page.screenshot({ path: info.outputPath('40-insights.png'), fullPage: true });
});
