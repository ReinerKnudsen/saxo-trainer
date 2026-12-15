// Ein Durchgang einer Melodie als Datensatz – Note für Note.
//
// Warum? Die App soll später erkennen, an welchen Stellen einer Melodie du immer wieder
// danebenliegst. Dafür reicht "x von y richtig" nicht: Wir brauchen pro Note, was erwartet
// und was gehört wurde – auch bei Treffern.
//
// Beispiel "entchen", Note 14: erwartet G4 (67), gehört F♯4 (66)
//   → { index: 14, expectedMidi: 67, heardMidi: 66, hit: false }
//
// Die Funktion ist rein (keine Uhr, keine Datenbank), damit sie sich einfach testen lässt.

import type { NoteStatus } from './piece-session.svelte';

export type PieceRunNote = {
  /** Position der Note in der Melodie (0-basiert). */
  index: number;
  /** Erwartete notierte MIDI-Nummer. */
  expectedMidi: number;
  /** Tatsächlich gehörte notierte MIDI-Nummer (auch bei Treffern gesetzt). */
  heardMidi: number;
  hit: boolean;
};

export type PieceRun = {
  pieceId: string;
  /** Unix-Millisekunden. */
  startedAt: number;
  endedAt: number;
  /** true, wenn alle Noten im Bereich gewertet wurden. */
  completed: boolean;
  /** Gespielter Bereich (Indizes, einschließlich). Heute immer die ganze Melodie. */
  range: { first: number; last: number };
  /** Nur gewertete Noten. */
  notes: PieceRunNote[];
};

type BuildInput = {
  pieceId: string;
  expectedMidi: number[];
  statuses: NoteStatus[];
  heardMidi: (number | null)[];
  startedAt: number;
  endedAt: number;
  range?: { first: number; last: number };
};

/** Baut den Datensatz eines Durchgangs. Gibt `null` zurück, wenn keine Note gewertet wurde. */
export function buildPieceRun(input: BuildInput): PieceRun | null {
  const { pieceId, expectedMidi, statuses, heardMidi, startedAt, endedAt } = input;
  const range = input.range ?? { first: 0, last: expectedMidi.length - 1 };

  const notes: PieceRunNote[] = [];
  for (let index = range.first; index <= range.last; index++) {
    const status = statuses[index];
    const heard = heardMidi[index];
    if (status === undefined || status === 'pending' || heard === null || heard === undefined) continue;
    notes.push({ index, expectedMidi: expectedMidi[index], heardMidi: heard, hit: status === 'hit' });
  }
  if (notes.length === 0) return null;

  return {
    pieceId,
    startedAt,
    endedAt,
    completed: notes.length === range.last - range.first + 1,
    range,
    notes
  };
}
