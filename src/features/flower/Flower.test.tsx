import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { runEngine } from '../../domain/engine';
import { DEFAULT_PHASE_COLORS } from '../../domain/types';
import { Flower, darken } from './Flower';

const model = runEngine({
  logs: [
    { date: '2026-11-12', flow: 'heavy', updatedAt: 0, rev: 1 },
    { date: '2026-11-13', flow: 'medium', updatedAt: 0, rev: 1 },
  ],
  events: [],
  hint: { min: 29, max: 32 },
  today: '2026-11-27',
});

describe('Flower', () => {
  it('renders one petal per day of the current cycle', () => {
    render(<Flower days={model.timeline} colors={DEFAULT_PHASE_COLORS} />);
    const petals = screen.getAllByRole('button');
    expect(petals).toHaveLength(model.timeline.length);
    expect(petals).toHaveLength(31);
  });

  it('marks today, and distinguishes logged from estimated petals', () => {
    render(<Flower days={model.timeline} colors={DEFAULT_PHASE_COLORS} />);
    const today = screen.getAllByRole('button').find((b) => b.getAttribute('aria-current') === 'date')!;
    expect(today).toHaveAttribute('aria-label', expect.stringContaining('Day 16'));
    const petals = screen.getAllByRole('button');
    expect(petals[0]).toHaveAttribute('data-source', 'observed');
    expect(petals[0]).toHaveAttribute('data-phase', 'menstruation');
    expect(petals[20]).toHaveAttribute('data-source', 'estimated');
  });

  it('selects a petal by click and keyboard', async () => {
    const onSelect = vi.fn();
    render(<Flower days={model.timeline} colors={DEFAULT_PHASE_COLORS} onSelectDay={onSelect} />);
    const user = userEvent.setup();
    await user.click(screen.getAllByRole('button')[2]!);
    expect(onSelect).toHaveBeenLastCalledWith(expect.objectContaining({ dayNumber: 3 }));

    // Roving focus: only one petal is tabbable, arrows move between petals.
    const tabbable = screen.getAllByRole('button').filter((b) => b.getAttribute('tabindex') === '0');
    expect(tabbable).toHaveLength(1);
    tabbable[0]!.focus();
    await user.keyboard('{ArrowRight}{Enter}');
    expect(onSelect).toHaveBeenLastCalledWith(expect.objectContaining({ dayNumber: 17 }));
  });

  it('renders the mascot without it being announced', () => {
    const { container } = render(
      <Flower days={model.timeline} colors={DEFAULT_PHASE_COLORS} mascot={{ look: { kind: 'bee', headwear: 'crown', glasses: true } }} />,
    );
    expect(container.querySelector('.mascot-move g[aria-hidden="true"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="mascot-accessories"]')?.children).toHaveLength(2);
  });

  it('renders a decorative, non-interactive thumbnail', () => {
    const { container } = render(
      <Flower days={model.timeline} colors={DEFAULT_PHASE_COLORS} interactive={false} />,
    );
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('darkens colours for outlines', () => {
    expect(darken('#ffffff', 0)).toBe('#ffffff');
    expect(darken('#ffffff', 1)).toBe('#3f3046');
  });
});
