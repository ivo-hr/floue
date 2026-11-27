import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../i18n/i18n';

const signIn = vi.fn(async () => {});
let status = { phase: 'off', syncing: false, pending: 0 } as Record<string, unknown>;
vi.mock('../../sync/cloud', () => ({
  cloudConfigured: true,
  signIn: () => signIn(),
  signOut: vi.fn(),
  syncNow: vi.fn(),
  deleteCloudData: vi.fn(),
  deleteAccount: vi.fn(),
  useCloudStatus: () => status,
}));

const { CloudSection } = await import('./CloudSection');

describe('CloudSection', () => {
  it('asks for explicit consent, including the not-end-to-end notice, before signing in', async () => {
    status = { phase: 'off', syncing: false, pending: 0 };
    render(
      <I18nProvider locale="en">
        <CloudSection />
      </I18nProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Turn on cloud sync' }));
    expect(screen.getByText(/not end-to-end encryption/)).toBeInTheDocument();
    const go = screen.getByRole('button', { name: 'Continue with Google' });
    expect(go).toBeDisabled();
    await userEvent.click(screen.getByRole('checkbox', { name: 'I understand and agree' }));
    await userEvent.click(go);
    expect(signIn).toHaveBeenCalledOnce();
  });

  it('shows the account, sync status and pending changes when on', () => {
    status = { phase: 'on', email: 'me@example.com', syncing: false, pending: 2, lastSyncedAt: Date.now() };
    render(
      <I18nProvider locale="es">
        <CloudSection />
      </I18nProvider>,
    );
    expect(screen.getByText('Sesión iniciada como me@example.com')).toBeInTheDocument();
    expect(screen.getByText(/ahora mismo/)).toBeInTheDocument();
    expect(screen.getByText(/2 cambios pendientes/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Borrar la cuenta en la nube' })).toBeInTheDocument();
  });
});
