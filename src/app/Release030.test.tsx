import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addDays, todayIso } from '../domain/dates';
import { repo } from '../db/repositories';
import { App } from './App';

beforeEach(async () => {
  await repo.deleteEverything();
  window.history.replaceState(null, '', '/');
  await repo.savePrefs({ onboarded: true, locale: 'en' });
});
afterEach(() => {
  vi.useRealTimers();
});

/** A pointer event with the fields jsdom leaves out. */
function pointer(el: Element, type: string, x: number, y: number, pointerType = 'touch') {
  const e = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
  Object.defineProperties(e, {
    pointerId: { value: 1 },
    isPrimary: { value: true },
    pointerType: { value: pointerType },
  });
  act(() => void el.dispatchEvent(e));
}

const cell = (date: string) => document.querySelector(`[data-date="${date}"]`)!;

describe('calendar gestures', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/calendar');
  });

  it('swipes up for the next month and down for the previous one', async () => {
    render(<App />);
    const grid = await screen.findByTestId('month-grid');
    await act(async () => {}); // let the grid's gesture listeners attach
    const title = () => screen.getByRole('heading', { level: 2, name: /\d{4}/ }).textContent;
    const now = title();
    const day = grid.querySelector('[data-date]')!;
    pointer(day, 'pointerdown', 100, 400);
    pointer(day, 'pointermove', 102, 340);
    pointer(day, 'pointerup', 102, 300);
    await waitFor(() => expect(title()).not.toBe(now));
    const next = title();
    expect(grid.firstElementChild?.nextElementSibling).toHaveClass('anim-slide-from-below');
    pointer(grid.querySelector('[data-date]')!, 'pointerdown', 100, 300);
    pointer(grid.querySelector('[data-date]')!, 'pointermove', 100, 360);
    pointer(grid.querySelector('[data-date]')!, 'pointerup', 100, 400);
    await waitFor(() => expect(title()).toBe(now));
    expect(next).not.toBe(now);
    // No day card opened by the swipes.
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('hold and drag selects a range of days and edits them together', async () => {
    // Four days in the middle of last month: always in the past, always one month view.
    const lastMonth = addDays(`${todayIso().slice(0, 7)}-01`, -1).slice(0, 7);
    const days = ['10', '11', '12', '13'].map((d) => `${lastMonth}-${d}`);
    await repo.upsertLog(days[0]!, { physical: ['cramps'] });
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Previous month' }));
    await waitFor(() => expect(cell(days[0]!)).not.toBeNull());
    await act(async () => {});
    const from = days[0]!;
    const to = days[days.length - 1]!;
    document.elementFromPoint = () => cell(to); // jsdom has no layout
    pointer(cell(from), 'pointerdown', 50, 50);
    await new Promise((r) => setTimeout(r, 520)); // hold
    pointer(cell(from), 'pointermove', 250, 50);
    expect(document.querySelectorAll('[data-in-range]')).toHaveLength(days.length);
    pointer(cell(from), 'pointerup', 250, 50);
    delete (document as { elementFromPoint?: unknown }).elementFromPoint;

    const sheet = await screen.findByRole('dialog');
    expect(sheet).toHaveAttribute('data-bulk', 'true');
    expect(sheet).toHaveTextContent(`${days.length} days selected`);
    const s = within(sheet);
    // Cramps is on one day only: drawn half-filled ("mixed"); tapping adds it to all.
    await waitFor(() => expect(s.getByRole('button', { name: 'Cramps' })).toHaveAttribute('aria-pressed', 'mixed'));
    fireEvent.click(s.getByRole('button', { name: 'Cramps' }));
    await waitFor(async () => {
      for (const d of days) expect((await repo.getLog(d))?.physical).toEqual(['cramps']);
    });
    expect(await screen.findByTestId('toast')).toHaveTextContent(`${days.length} days updated`);
    // Now all have it; tapping removes it from all…
    await waitFor(() => expect(s.getByRole('button', { name: 'Cramps' })).toHaveAttribute('aria-pressed', 'true'));
    fireEvent.click(s.getByRole('button', { name: 'Medium' }));
    await waitFor(async () => {
      for (const d of days) expect((await repo.getLog(d))?.flow).toBe('medium');
    });
    // …and Undo puts the days back as they were before that change.
    fireEvent.click(within(screen.getByTestId('toast')).getByRole('button', { name: 'Undo' }));
    await waitFor(async () => {
      for (const d of days) expect((await repo.getLog(d))?.flow).toBeUndefined();
    });
    // The first day can be marked as the period start.
    fireEvent.click(s.getByRole('checkbox', { name: /Mark the first day as period start/ }));
    await waitFor(async () => expect(await repo.db.cycleEvents.where('date').equals(from).count()).toBe(1));
    // Temperature, sleep and notes are one day at a time.
    expect(s.queryByRole('group', { name: 'Notes' })).toBeNull();
  });

  it('future days are left out of a selection', async () => {
    const { rangeDates } = await import('../features/calendar/useGridGestures');
    const today = '2026-12-10';
    expect(rangeDates({ from: '2026-12-12', to: '2026-12-08' }, today)).toEqual([
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
    ]);
    expect(rangeDates({ from: '2026-12-11', to: '2026-12-12' }, today)).toEqual([]);
  });
});

describe('back button, day stepping, countdown and shortcuts', () => {
  beforeEach(async () => {
    await repo.addPeriodStart(addDays(todayIso(), -4), 'user');
  });

  it('the back button closes the day card and the sheet together', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: /^Day 2,/ }));
    await user.click(await screen.findByRole('button', { name: 'Edit day' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    act(() => window.history.back());
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(window.location.pathname).toBe('/');
  });

  it('closing the sheet normally leaves no extra history entry', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Log today' }));
    await screen.findByRole('dialog');
    expect(window.history.state?.petalliOverlay).toBe(true);
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(window.history.state?.petalliOverlay).toBeFalsy());
  });

  it('swipes between days in the sheet, never into the future', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Log today' }));
    const sheet = await screen.findByRole('dialog');
    const swipe = (fromX: number, toX: number) => {
      fireEvent.touchStart(sheet, { touches: [{ clientX: fromX, clientY: 300 }] });
      fireEvent.touchMove(sheet, { touches: [{ clientX: (fromX + toX) / 2, clientY: 302 }] });
      fireEvent.touchMove(sheet, { touches: [{ clientX: toX, clientY: 302 }] });
      fireEvent.touchEnd(sheet, { changedTouches: [{ clientX: toX, clientY: 302 }] });
    };
    expect(sheet).toHaveTextContent('Day 5');
    swipe(500, 300); // left = next day: tomorrow can't be logged
    expect(screen.getByRole('dialog')).toHaveTextContent('Day 5');
    swipe(300, 500); // right = previous day
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveTextContent('Day 4'));
    swipe(500, 300);
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveTextContent('Day 5'));
  });

  it('the day card swipes into forecast days too', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: /^Day 5,/ }));
    const card = await screen.findByRole('dialog');
    fireEvent.touchStart(card, { touches: [{ clientX: 500, clientY: 600 }] });
    fireEvent.touchMove(card, { touches: [{ clientX: 400, clientY: 602 }] });
    fireEvent.touchEnd(card, { changedTouches: [{ clientX: 300, clientY: 602 }] });
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveTextContent('Day 6'));
    expect(screen.getByRole('dialog')).not.toHaveTextContent('Edit day'); // the future isn't editable
  });

  it('shows a countdown in the Next period card', async () => {
    render(<App />);
    expect(await screen.findByTestId('countdown')).toHaveTextContent(/in ~\d+ days/);
  });

  it('opens yesterday’s log from the home-screen shortcut', async () => {
    window.history.replaceState(null, '', '/?log=yesterday');
    render(<App />);
    const sheet = await screen.findByRole('dialog');
    expect(sheet).toHaveTextContent('Day 4');
    expect(window.location.search).toBe('');
  });
});
