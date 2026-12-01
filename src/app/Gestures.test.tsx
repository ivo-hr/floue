import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { addDays, todayIso } from '../domain/dates';
import { repo } from '../db/repositories';
import { App } from './App';

beforeEach(async () => {
  await repo.deleteEverything();
  window.history.replaceState(null, '', '/');
  await repo.savePrefs({ onboarded: true, locale: 'en' });
  await repo.addPeriodStart(addDays(todayIso(), -4), 'user');
});

const at = (x: number, y: number) => [{ clientX: x, clientY: y }];

/** A one-finger swipe from one point to another, in a few steps. */
function swipe(el: Element, from: [number, number], to: [number, number]) {
  fireEvent.touchStart(el, { touches: at(...from) });
  for (const k of [0.3, 0.6, 1]) {
    const x = from[0] + (to[0] - from[0]) * k;
    const y = from[1] + (to[1] - from[1]) * k;
    fireEvent.touchMove(el, { touches: at(x, y) });
  }
  fireEvent.touchEnd(el, { changedTouches: at(...to) });
}

const current = () => screen.getByRole('link', { current: 'page' });

describe('swipe gestures', () => {
  it('swipes between sections in the bottom bar order, and stops at either end', async () => {
    render(<App />);
    const main = (await screen.findByTestId('screen')).parentElement!;
    await act(async () => {}); // let the swipe listeners attach
    expect(current()).toHaveAccessibleName('Today');

    swipe(main, [100, 300], [100, 300]); // a tap is not a swipe
    swipe(main, [400, 300], [380, 420]); // mostly vertical: a scroll
    expect(current()).toHaveAccessibleName('Today');

    swipe(main, [100, 300], [300, 310]); // right on the first section: nothing before it
    expect(current()).toHaveAccessibleName('Today');

    for (const name of ['Calendar', 'Insights', 'Settings']) {
      swipe(main, [600, 300], [400, 310]);
      await waitFor(() => expect(current()).toHaveAccessibleName(name));
    }
    swipe(main, [600, 300], [400, 300]); // the last section has nothing after it
    expect(current()).toHaveAccessibleName('Settings');
    expect(window.location.pathname).toBe('/settings');

    swipe(main, [300, 300], [500, 300]);
    await waitFor(() => expect(current()).toHaveAccessibleName('Insights'));
    expect(screen.getByTestId('screen')).toHaveClass('anim-slide-from-left');
  });

  it('ignores swipes from the screen edge (the system back gesture)', async () => {
    render(<App />);
    const main = (await screen.findByTestId('screen')).parentElement!;
    swipe(main, [window.innerWidth - 5, 300], [window.innerWidth - 300, 300]);
    expect(current()).toHaveAccessibleName('Today');
  });

  it('drags the day sheet and the peek card down to close them', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Log today' }));
    const sheet = await screen.findByRole('dialog');

    // A small drag springs back; pages don't change while it's open.
    swipe(sheet, [200, 100], [200, 140]);
    swipe(sheet, [600, 100], [300, 100]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(current()).toHaveAccessibleName('Today');

    swipe(sheet, [200, 100], [200, 400]);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await user.click(await screen.findByRole('button', { name: /^Day 2,/ }));
    const peek = await screen.findByRole('dialog');
    swipe(peek, [200, 600], [200, 800]);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('does not close the sheet while its content is scrolled down', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Log today' }));
    const sheet = await screen.findByRole('dialog');
    const scroller = screen.getByRole('region', { name: 'Flow' }).parentElement!;
    scroller.scrollTop = 200;
    Object.defineProperty(scroller, 'scrollTop', { value: 200, configurable: true });
    swipe(screen.getByRole('region', { name: 'Flow' }), [200, 300], [200, 600]);
    await new Promise((r) => setTimeout(r, 250));
    expect(sheet).toBeInTheDocument();
  });
});
