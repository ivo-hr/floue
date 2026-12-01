import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { addDays, todayIso } from '../domain/dates';
import { repo } from '../db/repositories';
import { App } from './App';

beforeEach(async () => {
  await repo.deleteEverything();
  window.history.replaceState(null, '', '/');
  await repo.savePrefs({ onboarded: true, locale: 'en', tempUnit: 'C' });
  await repo.addPeriodStart(addDays(todayIso(), -6), 'user');
});

async function openTodaySheet() {
  const user = userEvent.setup();
  render(<App />);
  await user.click(await screen.findByRole('button', { name: 'Log today' }));
  return { user, sheet: await screen.findByRole('dialog') };
}

const todayLog = () => repo.getLog(todayIso());

describe('daily tracking', () => {
  it('logs symptoms, mood, energy and discharge type instantly', async () => {
    const { user, sheet } = await openTodaySheet();
    const s = within(sheet);
    await user.click(s.getByRole('button', { name: 'Cramps' }));
    await user.click(s.getByRole('button', { name: 'Headache' }));
    await user.click(s.getByRole('button', { name: 'Calm' }));
    await user.click(s.getByRole('button', { name: 'High' }));
    await user.click(s.getByRole('button', { name: 'Discharge' }));
    await user.click(await s.findByRole('button', { name: 'Creamy' }));
    await waitFor(async () =>
      expect(await todayLog()).toMatchObject({
        physical: ['cramps', 'headache'],
        mood: ['calm'],
        energy: 'high',
        intimate: ['discharge'],
        discharge: 'creamy',
      }),
    );
    // Untoggling clears back to "not recorded".
    await user.click(s.getByRole('button', { name: 'High' }));
    await waitFor(async () => expect((await todayLog())?.energy).toBeUndefined());
  });

  it('creates a custom symptom inline and logs it', async () => {
    const { user, sheet } = await openTodaySheet();
    const physical = within(within(sheet).getByRole('region', { name: 'Physical' }));
    await user.click(physical.getByRole('button', { name: '+ Add' }));
    await user.type(physical.getByLabelText('New symptom'), 'Back pain{Enter}');
    expect(await physical.findByRole('button', { name: 'Back pain', pressed: true })).toBeInTheDocument();
    const [custom] = await repo.db.customSymptoms.toArray();
    expect(custom).toMatchObject({ label: 'Back pain', category: 'physical' });
    expect((await todayLog())?.customSymptoms).toEqual([custom!.id]);
  });

  it('a custom mood picks a face, and the form closes without adding', async () => {
    const { user, sheet } = await openTodaySheet();
    const mood = within(within(sheet).getByRole('region', { name: 'Mood' }));
    await user.click(mood.getByRole('button', { name: '+ Add' }));
    // The field is 16px so phones don't zoom in, and ✕ closes the form.
    expect(mood.getByLabelText('New mood')).toHaveClass('text-base');
    await user.click(mood.getByRole('button', { name: 'Cancel' }));
    expect(mood.queryByLabelText('New mood')).toBeNull();

    await user.click(mood.getByRole('button', { name: '+ Add' }));
    expect(mood.getByRole('button', { name: 'Loved' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(mood.getByRole('button', { name: 'Cozy' }));
    await user.type(mood.getByLabelText('New mood'), 'Snuggly{Enter}');
    const chip = await mood.findByRole('button', { name: 'Snuggly', pressed: true });
    expect(chip.querySelector('[data-mood="cozy"]')).not.toBeNull();
    const [custom] = await repo.db.customSymptoms.toArray();
    expect(custom).toMatchObject({ label: 'Snuggly', category: 'mood', icon: 'cozy' });

    // The next new mood starts on a face nobody uses yet.
    await user.click(mood.getByRole('button', { name: '+ Add' }));
    await user.click(mood.getByRole('button', { name: 'Cancel' }));
    await repo.addCustomSymptom('Sweet', 'mood', 'loved');
    await user.click(mood.getByRole('button', { name: '+ Add' }));
    expect(mood.getByRole('button', { name: 'Excited' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('deleting a custom symptom in Settings removes the option but keeps logged days', async () => {
    const back = await repo.addCustomSymptom('Back pain', 'physical');
    const glow = await repo.addCustomSymptom('Glowy', 'mood', 'loved');
    await repo.upsertLog(todayIso(), { customSymptoms: [back.id] });
    window.history.replaceState(null, '', '/settings');
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: /^Tracking/ }));

    // Moods can change their face from Settings.
    await user.click(await screen.findByRole('button', { name: 'Change the face of Glowy' }));
    await user.click(screen.getByRole('button', { name: 'Grateful' }));
    await waitFor(async () => expect((await repo.db.customSymptoms.get(glow.id))?.icon).toBe('grateful'));

    // Deleting asks nothing, but offers Undo for a few seconds.
    await user.click(screen.getByRole('button', { name: 'Delete Back pain' }));
    await waitFor(() => expect(screen.queryByText('Back pain')).toBeNull());
    await user.click(within(screen.getByTestId('toast')).getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('Back pain')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete Back pain' }));
    await waitFor(() => expect(screen.queryByText('Back pain')).toBeNull());
    expect(screen.queryByRole('button', { name: /Show|Hide/ })).toBeNull();
    expect((await todayLog())?.customSymptoms).toEqual([back.id]);

    // The day that logged it still shows it; a day without it no longer offers it.
    await user.click(screen.getByRole('link', { name: 'Today' }));
    await user.click(await screen.findByRole('button', { name: 'Log today' }));
    const physical = within(within(await screen.findByRole('dialog')).getByRole('region', { name: 'Physical' }));
    const chip = physical.getByRole('button', { name: 'Back pain', pressed: true });
    await user.click(chip);
    await waitFor(() => expect(physical.queryByRole('button', { name: 'Back pain' })).toBeNull());
  });

  it('tints calendar days with the colour of the moods logged', async () => {
    const glow = await repo.addCustomSymptom('Glowy', 'mood', 'teary');
    await repo.upsertLog(addDays(todayIso(), -1), { mood: ['happy'] });
    await repo.upsertLog(todayIso(), { mood: ['happy'], customSymptoms: [glow.id] });
    await repo.upsertLog(addDays(todayIso(), -2), { physical: ['cramps'] });
    window.history.replaceState(null, '', '/calendar');
    render(<App />);
    const todayCell = await screen.findByRole('button', { current: 'date' });
    // Happy (#ffe08a) and teary (#97e2f2) blend evenly.
    await waitFor(() => expect(todayCell).toHaveAttribute('data-mood-tint', '#cbe1be'));
    // Days without a mood stay untinted.
    expect(document.querySelectorAll('[data-mood-tint]')).toHaveLength(todayIso().endsWith('-01') ? 1 : 2);
  });

  it('records temperature, LH, medication, sleep, sex and notes', async () => {
    const { user, sheet } = await openTodaySheet();
    const s = within(sheet);
    await user.click(s.getByText('More'));

    const bbt = within(s.getByRole('group', { name: 'Basal temperature' }));
    await user.click(bbt.getByRole('button', { name: '+ Set' }));
    await user.click(await bbt.findByRole('button', { name: 'Increase Basal temperature' }));

    await user.click(s.getByRole('button', { name: 'Positive' }));
    expect(await s.findByText(/does not confirm it/)).toBeInTheDocument();

    await user.type(s.getByLabelText('Add a medication'), 'Ibuprofen{Enter}');

    const sleep = within(s.getByRole('group', { name: 'Sleep' }));
    await user.click(sleep.getByRole('button', { name: '+ Set' }));
    await user.click(await sleep.findByRole('button', { name: 'Decrease Sleep' }));

    await user.click(s.getByRole('button', { name: 'Logged' }));
    await user.click(await s.findByRole('button', { name: 'Protected' }));

    await user.type(s.getByRole('textbox', { name: 'Notes' }), 'Felt good');
    await user.keyboard('{Escape}'); // closing flushes the note

    await waitFor(async () =>
      expect(await todayLog()).toMatchObject({
        bbt: { value: 36.55, unit: 'C' },
        lhTest: 'positive',
        medication: ['Ibuprofen'],
        sleepHours: 7,
        sexualActivity: { protected: true },
        notes: 'Felt good',
      }),
    );
  });

  it('clears a whole day, with Undo instead of a confirmation', async () => {
    await repo.upsertLog(todayIso(), { flow: 'light', mood: ['sad'] });
    await repo.addPeriodStart(todayIso(), 'user');
    const { user, sheet } = await openTodaySheet();
    await user.click(within(sheet).getByRole('button', { name: 'Clear this day' }));
    await waitFor(async () => expect(await todayLog()).toBeUndefined());
    expect(await repo.db.cycleEvents.where('date').equals(todayIso()).count()).toBe(0);
    const toast = await screen.findByTestId('toast');
    expect(toast).toHaveTextContent('Day cleared');
    await user.click(within(toast).getByRole('button', { name: 'Undo' }));
    await waitFor(async () => expect(await todayLog()).toMatchObject({ flow: 'light', mood: ['sad'] }));
    expect(await repo.db.cycleEvents.where('date').equals(todayIso()).count()).toBe(1);
  });

  it('removing a period start can be undone', async () => {
    const { user, sheet } = await openTodaySheet();
    await user.click(within(sheet).getByRole('checkbox', { name: /My period started this day/ }));
    await waitFor(async () => expect(await repo.db.cycleEvents.where('date').equals(todayIso()).count()).toBe(1));
    await user.click(within(sheet).getByRole('checkbox', { name: /My period started this day/ }));
    await waitFor(async () => expect(await repo.db.cycleEvents.where('date').equals(todayIso()).count()).toBe(0));
    await user.click(within(await screen.findByTestId('toast')).getByRole('button', { name: 'Undo' }));
    await waitFor(async () => expect(await repo.db.cycleEvents.where('date').equals(todayIso()).count()).toBe(1));
  });

  it('holding a pill pins it to Quick log', async () => {
    const { user, sheet } = await openTodaySheet();
    const acne = within(sheet).getByRole('button', { name: 'Acne' });
    fireEvent.pointerDown(acne, { pointerType: 'touch', clientX: 10, clientY: 10 });
    await new Promise((r) => setTimeout(r, 600));
    fireEvent.pointerUp(acne);
    fireEvent.click(acne); // the click after a hold doesn't log it
    await waitFor(async () => expect((await repo.getPrefs())?.pinnedQuick).toEqual(['physical:acne']));
    expect(await screen.findByTestId('toast')).toHaveTextContent('Pinned to Quick log');
    expect(acne).toHaveAttribute('data-pinned', 'true');
    expect((await todayLog())?.physical).toBeUndefined();
    await user.keyboard('{Escape}');
    // Pinned pills come first in Quick log even if never used, and can be unpinned there.
    const quick = within(await screen.findByTestId('quick-log'));
    const pinned = await quick.findByRole('button', { name: 'Acne' });
    expect(pinned).toHaveAttribute('data-pinned', 'true');
    fireEvent.pointerDown(pinned, { pointerType: 'touch', clientX: 10, clientY: 10 });
    await new Promise((r) => setTimeout(r, 600));
    fireEvent.pointerUp(pinned);
    await waitFor(async () => expect((await repo.getPrefs())?.pinnedQuick).toEqual([]));
  });

  it('quick log offers flow and frequently used symptoms on Today', async () => {
    await repo.upsertLog(addDays(todayIso(), -2), { physical: ['bloating'] });
    await repo.upsertLog(addDays(todayIso(), -1), { physical: ['bloating'], mood: ['anxious'] });
    const user = userEvent.setup();
    render(<App />);
    const quick = within(await screen.findByTestId('quick-log'));
    await user.click(quick.getByRole('button', { name: 'Spotting' }));
    await user.click(quick.getByRole('button', { name: 'Bloating' }));
    await user.click(quick.getByRole('button', { name: 'Anxious' }));
    await waitFor(async () =>
      expect(await todayLog()).toMatchObject({ flow: 'spotting', physical: ['bloating'], mood: ['anxious'] }),
    );
  });

  it('peek card summarises everything logged', async () => {
    await repo.upsertLog(todayIso(), { flow: 'medium', physical: ['acne'], notes: 'hello' });
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: /^Day 7,/ }));
    const peek = await screen.findByRole('dialog');
    expect(peek).toHaveTextContent('Flow: Medium');
    expect(peek).toHaveTextContent('Acne');
    expect(peek).toHaveTextContent('hello');
  });
});

describe('export and restore', () => {
  it('restores a backup file after confirmation, and rejects junk', async () => {
    await repo.upsertLog('2026-10-01', { flow: 'heavy' });
    const backup = await repo.exportBackup();
    await repo.deleteEverything();
    await repo.savePrefs({ onboarded: true, locale: 'en' });
    window.history.replaceState(null, '', '/settings');
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /^Sync, reminders & data/ }));
    const input = (await screen.findByTestId('restore-input')) as HTMLInputElement;

    fireEvent.change(input, { target: { files: [new File(['nope'], 'x.json')] } });
    expect(await screen.findByRole('status')).toHaveTextContent('does not look like a Petalli backup');

    const confirm = window.confirm;
    window.confirm = () => true;
    fireEvent.change(input, {
      target: { files: [new File([JSON.stringify(backup)], 'petalli.json', { type: 'application/json' })] },
    });
    await waitFor(async () => expect((await repo.getLog('2026-10-01'))?.flow).toBe('heavy'));
    window.confirm = confirm;
  });
});
