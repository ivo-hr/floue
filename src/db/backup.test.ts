import { describe, expect, it } from 'vitest';
import { BackupError, createBackup, csvField, parseBackup, toCsv } from './backup';

describe('backup', () => {
  const backup = createBackup(
    {
      dailyLogs: [{ date: '2026-11-01', flow: 'heavy', updatedAt: 1, rev: 1 }],
      cycleEvents: [{ id: 'e1', type: 'period_start', date: '2026-11-01', source: 'user', updatedAt: 1, rev: 1 }],
      customSymptoms: [{ id: 'c1', label: 'Back pain', category: 'physical', createdAt: 1 }],
      prefs: null,
    },
    new Date('2026-11-27T10:00:00Z'),
  );

  it('round-trips', () => {
    expect(parseBackup(JSON.stringify(backup))).toEqual(backup);
  });

  it.each([
    ['not json', '{oops'],
    ['wrong format', JSON.stringify({ ...backup, format: 'other' })],
    ['future version', JSON.stringify({ ...backup, version: 99 })],
    ['bad date', JSON.stringify({ ...backup, dailyLogs: [{ date: '2026-13-01' }] })],
    ['bad event', JSON.stringify({ ...backup, cycleEvents: [{ id: 1 }] })],
  ])('rejects %s', (_, text) => {
    expect(() => parseBackup(text)).toThrow(BackupError);
  });
});

describe('csv', () => {
  it('quotes fields and blocks formula injection', () => {
    expect(csvField('a,b')).toBe('"a,b"');
    expect(csvField('say "hi"')).toBe('"say ""hi"""');
    expect(csvField('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvField(undefined)).toBe('');
  });

  it('writes one row per day with stable keys', () => {
    const csv = toCsv(
      [
        {
          date: '2026-11-02',
          flow: 'light',
          physical: ['cramps', 'bloating'],
          customSymptoms: ['c1'],
          sexualActivity: { protected: true },
          notes: 'line1\nline2',
          updatedAt: 0,
          rev: 1,
        },
      ],
      [{ id: 'e', type: 'period_start', date: '2026-11-01', source: 'user', updatedAt: 0, rev: 1 }],
      [{ id: 'c1', label: 'Back pain', category: 'physical', createdAt: 0 }],
    );
    const lines = csv.split('\r\n');
    expect(lines[0]!.startsWith('date,period_start,flow')).toBe(true);
    expect(lines[1]).toBe('2026-11-01,yes,,,,,,,,,,,,,,,');
    expect(lines[2]).toContain('2026-11-02,,light,cramps; bloating,');
    expect(lines[2]).toContain(',yes,yes,Back pain,"line1\nline2"');
  });
});
