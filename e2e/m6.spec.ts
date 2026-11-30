import { expect, test } from '@playwright/test';

/**
 * Cloud sync entry point. The Supabase authorize call is intercepted, so this
 * test never talks to the real project or to Google.
 */
test('cloud: consent, then Google sign-in starts with PKCE', async ({ page }, info) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Welcome to Petalli' })).toBeVisible();
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res) => {
      const r = indexedDB.open('floue');
      r.onsuccess = () => res(r.result);
    });
    const tx = db.transaction(['prefs'], 'readwrite');
    tx.objectStore('prefs').put({
      id: 'prefs', onboarded: true, locale: 'en', weekStart: 'locale', mascot: { kind: 'bee' },
      palette: 'garden', reducedMotion: 'on', updatedAt: 0,
      phaseColors: { menstruation: '#f4a6bd', follicular: '#a8dcb0', ovulation: '#ffc39a', luteal: '#c9b8ec', late: '#dfe3ea' },
    });
    await new Promise((r) => (tx.oncomplete = r));
    db.close();
  });

  const supabaseCalls: string[] = [];
  await page.route('**/*.supabase.co/**', (route) => {
    supabaseCalls.push(route.request().url());
    return route.fulfill({ status: 200, contentType: 'text/html', body: '<h1>Google sign-in (stub)</h1>' });
  });

  await page.goto('/settings');
  await page.getByRole('button', { name: 'Turn on cloud sync' }).click();
  await expect(page.getByText(/not end-to-end encryption/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeDisabled();
  // Nothing has contacted the cloud before consent.
  expect(supabaseCalls).toHaveLength(0);
  await page.getByRole('checkbox', { name: 'I understand and agree' }).check();
  await page.screenshot({ path: info.outputPath('50-cloud-consent-page.png'), fullPage: true });
  await page.getByRole('button', { name: 'Continue with Google' }).click();

  await expect(page.getByRole('heading', { name: 'Google sign-in (stub)' })).toBeVisible();
  const authorize = new URL(supabaseCalls.find((u) => u.includes('/auth/v1/authorize'))!);
  expect(authorize.searchParams.get('provider')).toBe('google');
  expect(authorize.searchParams.get('code_challenge_method')).toBe('s256');
  expect(authorize.searchParams.get('redirect_to')).toMatch(/\/settings$/);
});
