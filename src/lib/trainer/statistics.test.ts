// Tests für die Auswertung: Einstufung der Trefferquote und Zählung pro Note.

import { describe, it, expect } from 'vitest';
import { masteryFor, statsPerNote } from '$lib/trainer/statistics';
import { writtenNoteFromMidi } from '$lib/music/notes';
import type { Attempt } from '$lib/trainer/results-store';

describe('masteryFor', () => {
  it.each([
    [null, 'unplayed'],
    [0, 'poor'],
    [0.19, 'poor'],
    [0.2, 'weak'],
    [0.45, 'medium'],
    [0.65, 'good'],
    [0.94, 'good'],
    [0.95, 'excellent'],
    [1, 'excellent']
  ] as const)('Quote %s → %s', (rate, expected) => {
    expect(masteryFor(rate)).toBe(expected);
  });
});

describe('statsPerNote', () => {
  const g4 = writtenNoteFromMidi(67);
  const a4 = writtenNoteFromMidi(69);
  const attempts = [
    { midi: 67, hit: true, reactionMs: 1800, playedAt: 1 },
    { midi: 67, hit: true, reactionMs: 2600, playedAt: 2 },
    { midi: 67, hit: false, reactionMs: 500, playedAt: 3 },
    { midi: 67, hit: true, reactionMs: 2200, playedAt: 4 }
  ] as Attempt[];

  it('zählt Versuche, Treffer und Quote', () => {
    const [stats] = statsPerNote([g4], attempts);
    expect(stats.played).toBe(4);
    expect(stats.hits).toBe(3);
    expect(stats.rate).toBe(0.75);
    expect(stats.mastery).toBe('good');
  });
  it('mittelt die Zeit nur über Treffer', () => {
    const [stats] = statsPerNote([g4], attempts);
    expect(stats.avgReactionMs).toBe(2200);
  });
  it('liefert null bei ungespielten Noten', () => {
    const [stats] = statsPerNote([a4], attempts);
    expect(stats.played).toBe(0);
    expect(stats.hits).toBe(0);
    expect(stats.rate).toBeNull();
    expect(stats.mastery).toBe('unplayed');
    expect(stats.avgReactionMs).toBeNull();
  });
});
