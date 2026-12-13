// Tests für die Geometrie des Notensystems: y-Position und Hilfslinien.

import { describe, it, expect } from 'vitest';
import { BOTTOM_LINE_STEP, BOTTOM_LINE_Y, LINE_GAP, TOP_LINE_STEP, ledgerSteps, yForStep } from '$lib/components/staff-geometry';
import { writtenNoteFromMidi } from '$lib/music/notes';

describe('yForStep', () => {
  it('E4 liegt auf der untersten Linie', () => {
    expect(yForStep(BOTTOM_LINE_STEP)).toBe(BOTTOM_LINE_Y);
  });
  it('ein Step höher liegt einen halben Linienabstand weiter oben', () => {
    expect(yForStep(BOTTOM_LINE_STEP + 1)).toBe(BOTTOM_LINE_Y - LINE_GAP / 2);
  });
  it('F5 liegt auf der obersten Linie', () => {
    expect(yForStep(TOP_LINE_STEP)).toBe(BOTTOM_LINE_Y - 4 * LINE_GAP);
  });
});

describe('ledgerSteps', () => {
  it('C4 hat eine Hilfslinie', () => {
    expect(ledgerSteps(writtenNoteFromMidi(60).staffStep)).toEqual([28]);
  });
  it('E4 hat keine', () => {
    expect(ledgerSteps(writtenNoteFromMidi(64).staffStep)).toEqual([]);
  });
  it('A5 (über dem System) hat eine Hilfslinie', () => {
    expect(ledgerSteps(writtenNoteFromMidi(81).staffStep)).toEqual([TOP_LINE_STEP + 2]);
  });
});
