import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../i18n/i18n';
import { repo } from '../../db/repositories';

const signIn = vi.fn(async () => {});
vi.mock('../../sync/cloud', () => ({
  cloudConfigured: true,
  signIn: () => signIn(),
  signOut: vi.fn(),
  syncNow: vi.fn(),
  deleteCloudData: vi.fn(),
  deleteAccount: vi.fn(),
  useCloudStatus: () => ({ phase: 'off', syncing: false, pending: 0 }),
}));

const { Onboarding } = await import('./Onboarding');

async function reachSyncStep() {
  const user = userEvent.setup();
  render(
    <I18nProvider locale="en">
      <Onboarding onLocaleChange={() => {}} />
    </I18nProvider>,
  );
  await user.click(screen.getByRole('button', { name: "Let's begin" }));
  await user.click(screen.getByRole('button', { name: /not sure/i }));
  await user.click(screen.getByRole('button', { name: 'Next' }));
  await user.click(screen.getByRole('button', { name: 'Frog' }));
  await user.click(screen.getByRole('button', { name: 'Next' }));
  expect(screen.getByRole('heading', { name: 'Keep your garden in sync?' })).toBeInTheDocument();
  return user;
}

describe('onboarding: optional sync step', () => {
  beforeEach(async () => {
    signIn.mockClear();
    await repo.deleteEverything();
  });

  it('can be skipped, finishing onboarding locally', async () => {
    const user = await reachSyncStep();
    expect(screen.getByText(/not end-to-end encryption/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Not now, keep it on this device' }));
    await waitFor(async () => expect((await repo.getPrefs())?.onboarded).toBe(true));
    expect((await repo.getPrefs())?.mascot.kind).toBe('frog');
    expect(signIn).not.toHaveBeenCalled();
  });

  it('saves the onboarding answers, then starts Google sign-in after consent', async () => {
    const user = await reachSyncStep();
    const go = screen.getByRole('button', { name: 'Continue with Google' });
    expect(go).toBeDisabled();
    await user.click(screen.getByRole('checkbox', { name: 'I understand and agree' }));
    await user.click(go);
    await waitFor(() => expect(signIn).toHaveBeenCalledOnce());
    expect((await repo.getPrefs())?.onboarded).toBe(true);
  });
});
