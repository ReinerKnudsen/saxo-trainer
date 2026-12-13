// Musik-Grundlagen: Notennamen, Stammtöne, Transposition.
//
// Wir rechnen intern immer mit MIDI-Nummern (C4 = 60, A4 = 69 = 440 Hz),
// weil man damit Halbtöne einfach addieren/vergleichen kann.
// "Notiert" heißt: so wie es im Notenblatt für B-Tenorsaxophon steht.
// "Klingend" heißt: was das Mikrofon tatsächlich hört.

/** Tenorsax in B klingt eine große None (14 Halbtöne) tiefer als notiert. */
export const TENOR_SAX_TRANSPOSITION = 14;

/**
 * Deutsche Notennamen pro Halbton (Index 0 = C).
 * Für schwarze Tasten nehmen wir die Namen, die man beim Saxophon am häufigsten liest
 * (Es und B statt Dis und Ais). Das betrifft nur die Anzeige erkannter Töne –
 * die Übungsnoten sind vorerst nur Stammtöne.
 */
const GERMAN_NAMES = ['C', 'Cis', 'D', 'Es', 'E', 'F', 'Fis', 'G', 'Gis', 'A', 'B', 'H'];

export function noteName(midi: number): string {
  return GERMAN_NAMES[((midi % 12) + 12) % 12];
}

/** Oktavnummer in wissenschaftlicher Schreibweise (C4 = tiefes C des Tenorsax, notiert). */
export function octaveOf(midi: number): number {
  return Math.floor(midi / 12) - 1;
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Klingende Frequenz → notierte MIDI-Nummer (als Kommazahl, für Cent-Berechnung). */
export function writtenMidiFromFrequency(frequency: number): number {
  return 69 + 12 * Math.log2(frequency / 440) + TENOR_SAX_TRANSPOSITION;
}

// ---------------------------------------------------------------------------
// Stammtöne und ihre Position im Notensystem
// ---------------------------------------------------------------------------

/**
 * Schreibweise jedes Halbtons im Notensystem: auf welchem Stammton er steht
 * (0 = C, 1 = D … 6 = H) und welches Vorzeichen er braucht.
 * Passend zu GERMAN_NAMES: Cis = C♯, Es = E♭, Fis = F♯, Gis = G♯, B = H♭.
 */
const SPELLING: { letterIndex: number; accidental: Accidental | null }[] = [
  { letterIndex: 0, accidental: null }, // C
  { letterIndex: 0, accidental: 'sharp' }, // Cis
  { letterIndex: 1, accidental: null }, // D
  { letterIndex: 2, accidental: 'flat' }, // Es
  { letterIndex: 2, accidental: null }, // E
  { letterIndex: 3, accidental: null }, // F
  { letterIndex: 3, accidental: 'sharp' }, // Fis
  { letterIndex: 4, accidental: null }, // G
  { letterIndex: 4, accidental: 'sharp' }, // Gis
  { letterIndex: 5, accidental: null }, // A
  { letterIndex: 6, accidental: 'flat' }, // B
  { letterIndex: 6, accidental: null } // H
];

export type Accidental = 'sharp' | 'flat';

/**
 * Eine Note, wie sie im Notensystem steht.
 * `staffStep` ist die "diatonische" Position: jede Linie und jeder Zwischenraum
 * zählt eins weiter. Damit kann die Notenzeile die Note platzieren, ohne Musiktheorie
 * zu kennen.
 */
export type WrittenNote = {
  midi: number;
  name: string;
  octave: number;
  staffStep: number;
  /** Vorzeichen vor der Note, null bei Stammtönen. */
  accidental: Accidental | null;
};

/** Beliebige notierte MIDI-Nummer → Note mit Position im System (z. B. 66 → Fis4 mit ♯). */
export function writtenNoteFromMidi(midi: number): WrittenNote {
  const { letterIndex, accidental } = SPELLING[((midi % 12) + 12) % 12];
  const octave = octaveOf(midi);
  return { midi, name: noteName(midi), octave, staffStep: octave * 7 + letterIndex, accidental };
}

/** Baut alle Stammtöne zwischen zwei MIDI-Nummern (einschließlich). */
export function naturalNotesBetween(lowMidi: number, highMidi: number): WrittenNote[] {
  const notes: WrittenNote[] = [];
  for (let midi = lowMidi; midi <= highMidi; midi++) {
    const note = writtenNoteFromMidi(midi);
    if (note.accidental === null) notes.push(note); // Halbton mit Vorzeichen → überspringen
  }
  return notes;
}
