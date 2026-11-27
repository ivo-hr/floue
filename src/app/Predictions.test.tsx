import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { addDays, todayIso } from '../domain/dates';
import { repo } from '../db/repositories';
import { App } from './App';

const today = todayIso();

/** Logs 4-day bleeds for cycles of the given lengths, ending with a cycle that started `currentDay - 1` days ago. */
async function seedHistory(lengths: number[], currentDay: number) {
  const curStart = addDays(today, -(currentDay - 1));
  const starts = [curStart];
  for (const l of [...lengths].reverse()) starts.unshift(addDays(starts[0]!, -l));
  for (const s of starts) for (let i = 0; i < 4; i++) await repo.upsertLog(addDays(s, i), { flow: 'medium' });
  return { curStart };
}

beforeEach(async () => {
  await repo.deleteEverything();
  window.history.replaceState(null, '', '/');
  await repo.savePrefs({ onboarded: true, locale: 'en' });
});

describe('prediction transparency', () => {
  it('shows how accurate recent estimates were', async () => {
    await seedHistory([29, 30, 29, 30, 29], 5);
    render(<App />);
    expect(await screen.findByTestId('accuracy')).toHaveTextContent(/Your last 3 periods arrived within ±1 day of/);
  });

  it('shows an upcoming fertile window with an inline disclaimer', async () => {
    await seedHistory([30, 30, 30], 3);
    render(<App />);
    const fertile = await screen.findByTestId('fertile');
    expect(fertile).toHaveTextContent('Fertile window (estimate)');
    expect(fertile).toHaveTextContent('not contraception');
  });

  it('a positive LH test this cycle updates the prediction, marks petals and explains itself', async () => {
    const { curStart } = await seedHistory([30, 30, 30], 18);
    await repo.upsertLog(addDays(curStart, 16), { lhTest: 'positive' });
    const user = userEvent.setup();
    const { container } = render(<App />);

    expect(await screen.findByTestId('evidence-basis')).toHaveTextContent('your LH test');
    expect(container.querySelectorAll('[data-testid="evidence-sparkle"]').length).toBeGreaterThan(0);
    expect(screen.getByText(/supported by your tests or temperature/)).toBeInTheDocument();

    // Ovulation estimated on day 18 (LH day 17 + 1): peek explains, without claiming confirmation.
    await user.click(screen.getByRole('button', { name: /^Day 18,/ }));
    const note = within(await screen.findByRole('dialog')).getByTestId('evidence-note');
    expect(note).toHaveTextContent('supported by your positive LH test');
    expect(note).toHaveTextContent('does not confirm ovulation');
  });
});
