// Tests für die Erinnerungsregel zur Sicherung (nur die reine Funktion).

import { describe, it, expect } from 'vitest';
import { BACKUP_INTERVAL_MS, isBackupDue } from '$lib/trainer/storage-protection';

const NOW = 1_800_000_000_000;
const DAY = 24 * 60 * 60 * 1000;

describe('isBackupDue', () => {
  it.each([
    ['kein Datum', null, true],
    ['genau 7 Tage', NOW - BACKUP_INTERVAL_MS, false],
    ['7 Tage + 1 ms', NOW - BACKUP_INTERVAL_MS - 1, true],
    ['1 Tag', NOW - DAY, false],
    ['Datum in der Zukunft', NOW + DAY, true],
    ['NaN', NaN, true]
  ] as const)('%s → %s', (_name, last, expected) => {
    expect(isBackupDue(last, NOW)).toBe(expected);
  });
});
