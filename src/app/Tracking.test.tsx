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

  it('clears a whole day', async () => {
    await repo.upsertLog(todayIso(), { flow: 'light', mood: ['sad'] });
    const { user, sheet } = await openTodaySheet();
    const confirm = window.confirm;
    window.confirm = () => true;
    await user.click(within(sheet).getByRole('button', { name: 'Clear this day' }));
    window.confirm = confirm;
    await waitFor(async () => expect(await todayLog()).toBeUndefined());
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
