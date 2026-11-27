import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../../i18n/i18n';
import { defaultPreferences } from '../../db/repositories';

const state = {
  settings: { enabled: false, types: { prePeriod: true, period: true, late: true, ovulation: true, streak: true } },
  support: 'ok' as 'ok' | 'ios-install' | 'unsupported',
  permission: 'default' as NotificationPermission,
};
const enable = vi.fn(async () => {
  state.settings = { ...state.settings, enabled: true };
  state.permission = 'granted';
  return 'ok' as const;
});
const test = vi.fn(async () => {});
const setType = vi.fn((type: string, on: boolean) => {
  state.settings = { ...state.settings, types: { ...state.settings.types, [type]: on } };
});

vi.mock('../../notify/notify', () => ({
  notifyConfigured: true,
  notifySupport: () => state.support,
  permission: () => state.permission,
  useNotifySettings: () => state.settings,
  enableNotifications: () => enable(),
  disableNotifications: vi.fn(async () => {}),
  setNotifyType: (t: string, on: boolean) => setType(t, on),
  testNotification: () => test(),
}));

const { NotificationsSection } = await import('./NotificationsSection');
const prefs = { ...defaultPreferences('en'), mascot: { kind: 'bee' as const, name: 'Pip' } };

function renderIt() {
  return render(
    <I18nProvider locale="en">
      <NotificationsSection prefs={prefs} />
    </I18nProvider>,
  );
}

describe('Settings → Notifications', () => {
  beforeEach(() => {
    state.settings = { ...state.settings, enabled: false };
    state.support = 'ok';
    state.permission = 'default';
    enable.mockClear();
    test.mockClear();
  });

  it('one switch turns notifications on and reveals the five kinds and the test button', async () => {
    const user = userEvent.setup();
    const { rerender } = renderIt();
    expect(screen.queryByTestId('notify-types')).toBeNull();
    await user.click(screen.getByRole('switch', { name: 'Turn on notifications' }));
    expect(enable).toHaveBeenCalledOnce();
    rerender(
      <I18nProvider locale="en">
        <NotificationsSection prefs={prefs} />
      </I18nProvider>,
    );
    for (const name of [/Before your period/, /Period day/, /Late period/, /Ovulation/, /Streaks/])
      expect(screen.getByRole('switch', { name })).toHaveAttribute('aria-checked', 'true');
    await user.click(screen.getByRole('switch', { name: /Late period/ }));
    expect(setType).toHaveBeenCalledWith('late', false);
    await user.click(screen.getByRole('button', { name: /Send a test notification/ }));
    expect(test).toHaveBeenCalledOnce();
    expect(screen.getByText(/not linked to your Google account/)).toBeInTheDocument();
  });

  it('explains the Home Screen step on iPhone and iPad', () => {
    state.support = 'ios-install';
    renderIt();
    expect(screen.getByText(/Add to Home Screen/)).toBeInTheDocument();
    expect(screen.queryByRole('switch')).toBeNull();
  });

  it('says how to unblock when permission is denied', async () => {
    enable.mockImplementationOnce(async () => 'denied' as never);
    const user = userEvent.setup();
    renderIt();
    await user.click(screen.getByRole('switch', { name: 'Turn on notifications' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/blocked/);
  });
});
