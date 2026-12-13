// Tests für die Melodie-Daten. parseMelody prüft beim Import schon die Taktlängen;
// hier sichern wir zusätzlich Eindeutigkeit und Tonumfang ab.

import { describe, it, expect } from 'vitest';
import { PIECES } from '$lib/pieces/pieces';

describe('PIECES', () => {
  it('ist nicht leer', () => {
    expect(PIECES.length).toBeGreaterThan(0);
  });
  it('hat eindeutige ids', () => {
    const ids = PIECES.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it.each(PIECES.map((p) => [p.id, p] as const))('%s: Noten im Bereich MIDI 60–84', (_id, piece) => {
    expect(piece.notes.length).toBeGreaterThan(0);
    for (const note of piece.notes) {
      expect(note.midi).toBeGreaterThanOrEqual(60);
      expect(note.midi).toBeLessThanOrEqual(84);
    }
  });
});
