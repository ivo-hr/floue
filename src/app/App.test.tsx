import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { addDays, todayIso } from '../domain/dates';
import { repo } from '../db/repositories';
import { App } from './App';

beforeEach(async () => {
  await repo.deleteEverything();
  window.history.replaceState(null, '', '/');
});

describe('App', () => {
  it('onboards a new user and shows their flower', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'English' }));
    await user.click(screen.getByRole('button', { name: "Let's begin" }));

    const start = addDays(todayIso(), -9);
    const dateInput = screen.getByLabelText('When did your last period start?');
    await user.type(dateInput, start);
    await user.click(screen.getByRole('button', { name: 'Next' }));

    await user.click(screen.getByRole('button', { name: '29–32 days' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));

    await user.click(screen.getByRole('button', { name: 'Bee' }));
    await user.click(screen.getByRole('button', { name: 'Plant my flower' }));

    // Day 10 of a ~30-day estimated cycle.
    expect(await screen.findByText('Day 10')).toBeInTheDocument();
    expect(screen.getByText('Low confidence')).toBeInTheDocument();
    const prefs = await repo.getPrefs();
    expect(prefs).toMatchObject({ onboarded: true, mascot: { kind: 'bee' } });
  });

  it('skipping the date leaves a seed that blooms once a period is logged', async () => {
    await repo.savePrefs({ onboarded: true, locale: 'en' });
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByText('Your flower is still a seed')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'My period started on this day' }));
    expect(await screen.findByText('Day 1')).toBeInTheDocument();
  });

  it('logs flow for today from the day sheet', async () => {
    await repo.savePrefs({ onboarded: true, locale: 'en' });
    await repo.addPeriodStart(addDays(todayIso(), -3), 'user');
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Log today' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Not recorded');
    await user.click(screen.getByRole('button', { name: 'Light' }));
    await waitFor(async () => expect((await repo.getLog(todayIso()))?.flow).toBe('light'));
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('switches language and navigates sections', async () => {
    await repo.savePrefs({ onboarded: true, locale: 'en' });
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('link', { name: 'Settings' }));
    await user.click(screen.getByRole('button', { name: 'Español' }));
    expect(await screen.findByRole('link', { name: 'Ajustes' })).toHaveAttribute('aria-current', 'page');
    expect(window.location.pathname).toBe('/settings');
  });
});
