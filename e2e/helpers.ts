/** Finishes onboarding after the mascot step, with or without the optional sync step. */
export async function finishOnboarding(page: import('@playwright/test').Page, shot?: string) {
  const plant = page.getByRole('button', { name: 'Plant my flower' });
  if (await plant.isVisible()) return plant.click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('heading', { name: 'Keep your garden in sync?' }).waitFor();
  if (shot) await page.screenshot({ path: shot, fullPage: true });
  await page.getByRole('button', { name: 'Not now, keep it on this device' }).click();
}
