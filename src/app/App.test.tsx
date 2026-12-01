import { render, screen, waitFor, within } from '@testing-library/react';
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
    await user.click(within(dialog).getByRole('button', { name: 'Light' }));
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

  it('tapping a petal shows a peek card that leads to editing', async () => {
    await repo.savePrefs({ onboarded: true, locale: 'en', mascot: { kind: 'bee', name: 'Pip' } });
    await repo.addPeriodStart(addDays(todayIso(), -4), 'user');
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByTestId('greeting')).toHaveTextContent('Pip');

    await user.click(await screen.findByRole('button', { name: /^Day 2,/ }));
    const peek = await screen.findByRole('dialog');
    expect(peek).toHaveTextContent('Day 2');
    expect(peek).toHaveTextContent('Nothing logged yet');
    await user.click(screen.getByRole('button', { name: 'Edit day' }));
    expect(await screen.findByRole('heading', { name: /Day 2 ·/ })).toBeInTheDocument();
  });

  it('future petals can be peeked but not edited', async () => {
    await repo.savePrefs({ onboarded: true, locale: 'en' });
    await repo.addPeriodStart(addDays(todayIso(), -4), 'user');
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: /^Day 10,/ }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit day' })).toBeNull();
  });

  it('calendar shows the month with phases, forecasts and the garden', async () => {
    await repo.savePrefs({ onboarded: true, locale: 'en' });
    // Two complete cycles + current.
    for (const back of [64, 34, 3]) {
      for (let i = 0; i < 4; i++) await repo.upsertLog(addDays(todayIso(), -back + i), { flow: 'medium' });
    }
    window.history.replaceState(null, '', '/calendar');
    const user = userEvent.setup();
    render(<App />);
    const todayCell = await screen.findByRole('button', { current: 'date' });
    expect(todayCell).toHaveAttribute('data-phase', 'menstruation');
    expect(screen.getByRole('heading', { name: 'Your garden' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Show cycle starting/ })).toHaveLength(2);

    // Forecast cycles are marked on future months.
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    await user.click(screen.getByRole('button', { name: 'Next month' }));
    const forecast = document.querySelectorAll('[data-forecast="2"], [data-forecast="3"]');
    expect(forecast.length).toBeGreaterThan(0);
  });

  it('palette and mascot customisation persist', async () => {
    await repo.savePrefs({ onboarded: true, locale: 'en' });
    window.history.replaceState(null, '', '/settings');
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Ocean' }));
    // Accessories live in one dropdown; the animal and colour stay outside it.
    await user.click(screen.getByText('Accessories'));
    await user.click(screen.getByRole('button', { name: 'Flower crown' }));
    await user.click(screen.getByRole('button', { name: 'Round glasses' }));
    await user.click(screen.getByRole('button', { name: 'Scarf' }));
    await user.click(screen.getByRole('button', { name: 'Hedgehog' }));
    await user.type(screen.getByLabelText('Name'), 'Lola');
    await waitFor(async () =>
      expect(await repo.getPrefs()).toMatchObject({
        palette: 'ocean',
        phaseColors: { follicular: '#9ad4e6' },
        mascot: { kind: 'hedgehog', headwear: 'crown', face: 'glasses', neck: 'scarf', name: 'Lola' },
      }),
    );
    // One face item at a time: the monocle replaces the glasses.
    await user.click(screen.getByRole('button', { name: 'Monocle' }));
    await waitFor(async () => expect((await repo.getPrefs())?.mascot.face).toBe('monocle'));
    expect(await screen.findByText('Flower crown · Monocle · Scarf')).toBeInTheDocument();
  });

  it('shows looks saved before face and neck items with their old glasses and scarf', async () => {
    await repo.savePrefs({ onboarded: true, locale: 'en', mascot: { kind: 'bee', glasses: true, scarf: true } });
    window.history.replaceState(null, '', '/settings');
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByText('Round glasses · Scarf')).toBeInTheDocument();
    await user.click(screen.getByText('Accessories'));
    expect(screen.getByRole('button', { name: 'Round glasses' })).toHaveAttribute('aria-pressed', 'true');
    // Picking a new item drops the old flag, so it can't come back later.
    await user.click(screen.getByRole('button', { name: 'Aviators' }));
    await waitFor(async () => {
      const m = (await repo.getPrefs())?.mascot;
      expect(m?.face).toBe('aviators');
      expect(m?.glasses).toBeUndefined();
    });
  });

  it('switches to the dark theme and back to following the system', async () => {
    await repo.savePrefs({ onboarded: true, locale: 'en' });
    window.history.replaceState(null, '', '/settings');
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Dark' }));
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('dark'));
    expect((await repo.getPrefs())?.theme).toBe('dark');
    await user.click(screen.getAllByRole('button', { name: 'Follow system' })[0]!);
    await waitFor(() => expect(document.documentElement.dataset.theme).toBeUndefined());
  });

  it('shows About with version, GitHub link and the dedication', async () => {
    await repo.savePrefs({ onboarded: true, locale: 'es' });
    window.history.replaceState(null, '', '/settings');
    const user = userEvent.setup();
    render(<App />);
    // Settings groups start closed (except the first); About shows the version even closed.
    const about = await screen.findByRole('button', { name: /^Acerca de/ });
    expect(about).toHaveAttribute('aria-expanded', 'false');
    expect(about).toHaveTextContent(/Versión \d+\.\d+\.\d+/);
    await user.click(about);
    expect(await screen.findByRole('heading', { name: 'Acerca de Petalli' })).toBeInTheDocument();
    expect(screen.getByTestId('app-version')).toHaveTextContent(/^Versión \d+\.\d+\.\d+( - \S.*)?$/);
    const link = screen.getByRole('link', { name: 'Petalli en GitHub' });
    expect(link).toHaveAttribute('href', 'https://github.com/ivo-hr/petalli');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByTestId('dedication')).toHaveTextContent('Para tí, R 💕');
    expect(screen.getByText('Hecho con cariño por ivo-hr 🐻')).toBeInTheDocument();
  });
});
