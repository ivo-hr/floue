import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MASCOT_KINDS, type MascotLook } from '../../domain/types';
import { I18nProvider, makeTranslator } from '../../i18n/i18n';
import { Flower } from '../flower/Flower';
import { GREETING_BANKS, greetingPools, pickGreeting, seasonOf, timeOfDay } from './greeting';
import { GreetingPill } from './GreetingPill';
import { hopMascot, travelOf } from './hop';
import type { GreetingBank } from './greetings/types';

const allLines = (b: GreetingBank) => [
  ...Object.values(b.phase).flat(),
  ...Object.values(b.time).flat(),
  ...Object.values(b.species).flat(),
  ...Object.values(b.outfit).flat(),
  ...b.weekend,
  ...Object.values(b.season).flat(),
  ...Object.values(b.holiday).flat(),
];

describe('greeting bank', () => {
  for (const [locale, bank] of Object.entries(GREETING_BANKS)) {
    it(`${locale}: has well over 100 lines, each naming the friend, no duplicates`, () => {
      const lines = allLines(bank);
      expect(lines.length).toBeGreaterThan(200);
      expect(new Set(lines).size).toBe(lines.length);
      for (const l of lines) expect(l, l).toContain('{name}');
    });

    it(`${locale}: covers every phase, time, friend and outfit item`, () => {
      for (const list of Object.values(bank.phase)) expect(list.length).toBeGreaterThanOrEqual(20);
      for (const list of Object.values(bank.time)) expect(list.length).toBeGreaterThanOrEqual(8);
      for (const k of MASCOT_KINDS) expect(bank.species[k].length).toBeGreaterThan(0);
      for (const list of Object.values(bank.outfit)) expect(list.length).toBeGreaterThan(0);
    });

    it(`${locale}: never names a cycle phase or talks like a doctor`, () => {
      const banned =
        /\b(period|menstrua|ovulat|luteal|follicular|fertile|pms|regla|ovulaci|fértil|síntoma|symptom|doctor|médic|medic)/i;
      for (const l of allLines(bank)) expect(l, l).not.toMatch(banned);
    });
  }

  it('Spanish never uses "o/a" style gender slashes', () => {
    for (const l of allLines(GREETING_BANKS.es)) expect(l).not.toMatch(/\w+o\/a\b|\(a\)/);
  });
});

describe('picking a line', () => {
  const t = makeTranslator('en');
  const look: MascotLook = { kind: 'frog', headwear: 'beanie', name: 'Pip' };

  it('knows the time of day and the season', () => {
    expect(timeOfDay(new Date(2026, 0, 1, 7))).toBe('morning');
    expect(timeOfDay(new Date(2026, 0, 1, 15))).toBe('afternoon');
    expect(timeOfDay(new Date(2026, 0, 1, 20))).toBe('evening');
    expect(timeOfDay(new Date(2026, 0, 1, 2))).toBe('night');
    expect(seasonOf(new Date(2026, 3, 10))).toBe('spring');
    expect(seasonOf(new Date(2026, 10, 27))).toBe('autumn');
  });

  it('includes outfit, weekend and holiday lines when they apply', () => {
    const xmas = greetingPools(GREETING_BANKS.en, { phase: 'luteal', now: new Date(2026, 11, 25, 10), look });
    const all = xmas.flatMap((p) => p.lines);
    expect(all).toContain('Merry Christmas from {name}! 🎄');
    expect(all).toContain('{name} pulled their beanie down over their ears 🧢');
    const saturday = greetingPools(GREETING_BANKS.en, { phase: 'luteal', now: new Date(2026, 10, 28, 10), look });
    expect(saturday.flatMap((p) => p.lines)).toContain(GREETING_BANKS.en.weekend[0]);
  });

  it('fills in the name and never repeats the previous line', () => {
    const ctx = { phase: 'follicular' as const, now: new Date(2026, 4, 5, 10), look };
    let prev: string | undefined;
    for (let i = 0; i < 50; i++) {
      const line = pickGreeting('en', ctx, t, prev);
      expect(line).toContain('Pip');
      expect(line).not.toBe(prev);
      prev = line;
    }
  });

  it('mostly says sleepy things at night', () => {
    const ctx = { phase: 'ovulation' as const, now: new Date(2026, 4, 5, 2), look: { kind: 'bee' as const } };
    const night = new Set(GREETING_BANKS.en.time.night.map((l) => l.replace('{name}', 'Bee')));
    let hits = 0;
    for (let i = 0; i < 300; i++) if (night.has(pickGreeting('en', ctx, t))) hits++;
    expect(hits).toBeGreaterThan(120);
  });
});

describe('greeting pill', () => {
  it('shows a new line when tapped', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider locale="es">
        <GreetingPill phase="menstruation" look={{ kind: 'snail', name: 'Lola' }} now={new Date(2026, 1, 3, 10)} />
      </I18nProvider>,
    );
    const pill = screen.getByTestId('greeting');
    const first = pill.textContent;
    expect(first).toContain('Lola');
    await user.click(pill);
    expect(pill.textContent).not.toBe(first);
  });
});

describe('garden friend trips', () => {
  it('flies, jumps or crawls depending on the species', () => {
    expect(travelOf('butterfly')).toBe('fly');
    expect(travelOf('frog')).toBe('jump');
    expect(travelOf('snail')).toBe('crawl');
  });

  it('arrives when the flower appears, and pops out and back on request', () => {
    vi.useFakeTimers();
    try {
      const days = Array.from({ length: 28 }, (_, i) => ({
        date: `2026-11-${String(i + 1).padStart(2, '0')}`,
        dayNumber: i + 1,
        phase: 'follicular',
        source: 'estimated',
        isToday: i === 3,
      }));
      render(
        <I18nProvider locale="en">
          <Flower days={days as never} colors={GREETING_COLORS} mascot={{ look: { kind: 'frog' } }} />
        </I18nProvider>,
      );
      const trip = () => screen.getByTestId('mascot-trip');
      expect(trip()).toHaveAttribute('data-stage', 'enter');
      expect(trip().getAttribute('class')).toBe('mascot-enter-jump');
      act(() => vi.advanceTimersByTime(2000));
      expect(trip()).toHaveAttribute('data-stage', 'idle');
      act(() => hopMascot());
      expect(trip()).toHaveAttribute('data-stage', 'leave');
      act(() => vi.advanceTimersByTime(1000));
      expect(trip()).toHaveAttribute('data-stage', 'enter');
      act(() => vi.advanceTimersByTime(2000));
      expect(trip()).toHaveAttribute('data-stage', 'idle');
    } finally {
      vi.useRealTimers();
    }
  });
});

const GREETING_COLORS = {
  menstruation: '#f792b8',
  follicular: '#9fdcae',
  ovulation: '#fcc08f',
  luteal: '#b4b6f5',
  late: '#dfe3ea',
};
