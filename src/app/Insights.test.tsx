import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { addDays, todayIso } from '../domain/dates';
import { repo } from '../db/repositories';
import { App } from './App';

beforeEach(async () => {
  await repo.deleteEverything();
  window.history.replaceState(null, '', '/insights');
});

async function seed(lengths: number[], locale: 'en' | 'es' = 'en') {
  await repo.savePrefs({ onboarded: true, locale });
  // Build backwards from a cycle that started 3 days ago.
  const starts = [addDays(todayIso(), -3)];
  for (const l of [...lengths].reverse()) starts.unshift(addDays(starts[0]!, -l));
  for (const [i, s] of starts.entries()) {
    for (let d = 0; d < 4; d++) await repo.upsertLog(addDays(s, d), { flow: 'medium' });
    const next = starts[i + 1];
    if (next) await repo.upsertLog(addDays(next, -2), { physical: ['headache'], mood: ['irritable'] });
  }
}

describe('Insights', () => {
  it('shows an encouraging empty state without history', async () => {
    await repo.savePrefs({ onboarded: true, locale: 'en' });
    render(<App />);
    expect(await screen.findByText(/your personal statistics will bloom here/)).toBeInTheDocument();
    expect(screen.getByText(/recurring patterns will appear here/)).toBeInTheDocument();
  });

  it('summarises cycles, charts history and explains patterns softly with details on demand', async () => {
    await seed([28, 28, 28, 28, 33, 33, 34]);
    const user = userEvent.setup();
    render(<App />);

    const summary = within(await screen.findByTestId('insights-summary'));
    expect(summary.getByText('28–34 days')).toBeInTheDocument();
    expect(summary.getByText('Based on 7 complete cycles.')).toBeInTheDocument();

    const history = within(screen.getByTestId('insights-history'));
    expect(history.getAllByTestId('history-bar')).toHaveLength(7);
    await user.click(history.getByText('Show as table'));
    expect(history.getAllByRole('row')).toHaveLength(8);

    const patterns = within(screen.getByTestId('insights-patterns'));
    expect(patterns.getByText('Headache often shows up in the days before your period.')).toBeInTheDocument();
    expect(patterns.getByText('Feeling irritable is common in the days before your period.')).toBeInTheDocument();
    await user.click(patterns.getAllByText('Details')[0]!);
    expect(patterns.getAllByText(/Logged 2 days before your period in 7 of your last 7 tracked cycles/)[0]).toBeVisible();
    expect(patterns.getByText(/not diagnoses/)).toBeInTheDocument();

    expect(screen.getByTestId('insights-changes')).toHaveTextContent(/recent cycles have been a bit longer/);
    expect(screen.getByTestId('insights-changes')).toHaveTextContent(/health professional/);
    expect(screen.getByTestId('insights-confidence')).toHaveTextContent('How recent estimates did');
  });

  it('uses feminine Spanish for mood patterns', async () => {
    await seed([30, 30, 30, 30], 'es');
    render(<App />);
    expect(await screen.findByText('Sentirte irritable es habitual los días antes de tu regla.')).toBeInTheDocument();
    expect(screen.getByText('Dolor de cabeza suele aparecer los días antes de tu regla.')).toBeInTheDocument();
  });
});
