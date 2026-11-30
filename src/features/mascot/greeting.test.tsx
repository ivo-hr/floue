import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MASCOT_KINDS, type MascotLook } from '../../domain/types';
import { I18nProvider, makeTranslator } from '../../i18n/i18n';
import { Flower } from '../flower/Flower';
import { GREETING_BANKS, greetingPools, pickGreeting, pickGreetingLine, seasonOf, timeOfDay } from './greeting';
import { repo } from '../../db/repositories';
import { GreetingPill, LONG_PRESS_MS } from './GreetingPill';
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

describe('favourite lines', () => {
  const t = makeTranslator('en');
  /** A small seeded generator, so the counts are the same on every run. */
  const seeded = (seed: number) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  const count = (ctx: Parameters<typeof pickGreetingLine>[1], template: string, n = 20000) => {
    const random = seeded(7);
    let hits = 0;
    for (let i = 0; i < n; i++) if (pickGreetingLine('en', ctx, t, undefined, random).template === template) hits++;
    return hits;
  };

  it('makes a favourite about twice as likely when it fits', () => {
    const look: MascotLook = { kind: 'frog', face: 'masquerade' };
    const line = GREETING_BANKS.en.outfit.masquerade[0]!;
    const ctx = { phase: 'follicular' as const, now: new Date(2026, 4, 5, 10), look };
    const before = count(ctx, line);
    const after = count({ ...ctx, favourites: [line] }, line);
    expect(before).toBeGreaterThan(50);
    expect(after / before).toBeGreaterThan(1.75);
    expect(after / before).toBeLessThan(2.25);
  });

  it('never brings a favourite up when it does not fit', () => {
    const mask = GREETING_BANKS.en.outfit.masquerade[0]!;
    const evening = GREETING_BANKS.en.time.evening[0]!;
    // Changed outfit: no masquerade lines. Midday: no evening lines.
    const ctx = { phase: 'follicular' as const, now: new Date(2026, 4, 5, 12), look: { kind: 'frog' as const, face: 'monocle' as const }, favourites: [mask, evening] };
    expect(count(ctx, mask, 3000)).toBe(0);
    expect(count(ctx, evening, 3000)).toBe(0);
    // In the evening, the evening favourite is back.
    expect(count({ ...ctx, now: new Date(2026, 4, 5, 19) }, evening, 3000)).toBeGreaterThan(0);
  });

  it('long press marks the line as a favourite (and again removes it); a tap still shows a new line', async () => {
    await repo.savePrefs({ onboarded: true, locale: 'en' });
    const props = { phase: 'follicular' as const, look: { kind: 'bee' as const }, now: new Date(2026, 4, 5, 10) };
    const { rerender } = render(
      <I18nProvider locale="en">
        <GreetingPill {...props} favourites={[]} />
      </I18nProvider>,
    );
    const pill = screen.getByTestId('greeting');
    const text = pill.querySelector('[aria-live]')!.textContent;
    const hold = async () => {
      fireEvent.pointerDown(pill, { pointerType: 'touch', clientX: 10, clientY: 10 });
      await act(() => new Promise((r) => setTimeout(r, LONG_PRESS_MS + 50)));
      fireEvent.pointerUp(pill);
      fireEvent.click(pill); // the release after a long press
    };

    await hold();
    await waitFor(async () => expect((await repo.getPrefs())?.favouriteGreetings).toHaveLength(1));
    const favourites = (await repo.getPrefs())!.favouriteGreetings!;
    expect(favourites[0]!.replaceAll('{name}', 'Bee')).toBe(text);
    // The same line stays: releasing a long press isn't a tap.
    expect(pill.querySelector('[aria-live]')!.textContent).toBe(text);

    rerender(
      <I18nProvider locale="en">
        <GreetingPill {...props} favourites={favourites} />
      </I18nProvider>,
    );
    expect(pill).toHaveAttribute('data-favourite', 'true');
    expect(screen.getByTestId('greeting-heart')).toBeInTheDocument();

    await hold();
    await waitFor(async () => expect((await repo.getPrefs())?.favouriteGreetings).toEqual([]));

    // A quick tap is just "another line".
    fireEvent.pointerDown(pill, { pointerType: 'touch', clientX: 10, clientY: 10 });
    fireEvent.pointerUp(pill);
    fireEvent.click(pill);
    expect(pill.querySelector('[aria-live]')!.textContent).not.toBe(text);
    expect((await repo.getPrefs())?.favouriteGreetings).toEqual([]);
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
