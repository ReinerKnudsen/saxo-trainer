// Eingebaute Melodien.
//
// Jede Melodie steht als kurze Text-Zeile im Code, Takte getrennt durch `|`:
//   "G4 A4 H4 C5 | H4 A4 G4/2"
// Schreibweise einer Note: Name + Oktave, optional mit Notenwert dahinter:
//   G4     Viertel (1 Schlag)
//   G4/2   Halbe   (2 Schläge)
//   G4/2.  punktierte Halbe (3 Schläge)
//   G4/1   Ganze   (4 Schläge)
// Beim Einlesen wird geprüft, ob jeder Takt genau voll ist – Tippfehler fallen so sofort auf.
//
// Alle Töne sind notiert (B-Tenorsax), deutsche Namen (H = B natural), nur Stammtöne,
// Umfang C4 bis C6 wie im Noten-Blitz. Die App bewertet nur die Tonhöhe; die Notenwerte
// werden angezeigt und vorgespielt, aber (noch) nicht geprüft.

import { writtenNoteFromMidi, type WrittenNote } from '$lib/music/notes';

/** Eine Note der Melodie: Tonhöhe plus Länge in Schlägen (Viertel = 1). */
export type PieceNote = WrittenNote & { beats: number };

export type Piece = {
  id: string;
  title: string;
  /** Ein Satz, worum es in der Melodie geht. */
  description: string;
  /** 1 = leicht … 3 = schwerer – nur zur Sortierung und Anzeige. */
  level: 1 | 2 | 3;
  /** Eigene Komposition oder bekannte (gemeinfreie) Melodie. */
  kind: 'own' | 'known';
  /** Bei bekannten Melodien: Herkunft und warum gemeinfrei. */
  origin?: string;
  beatsPerBar: number;
  notes: PieceNote[];
};

const LETTER_SEMITONE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, H: 11 };
const BEATS_FOR_VALUE: Record<string, number> = { '': 1, '/2': 2, '/2.': 3, '/1': 4 };

/** "G4/2" → G4 als Halbe. Wirft einen Fehler bei Tippfehlern. */
function parseNote(token: string): PieceNote {
  const match = /^([CDEFGAH])(\d)(\/1|\/2\.?)?$/.exec(token);
  if (!match) throw new Error(`Unbekannte Note in Melodie: "${token}"`);
  const [, letter, octave, value = ''] = match;
  const note = writtenNoteFromMidi((Number(octave) + 1) * 12 + LETTER_SEMITONE[letter]);
  return { ...note, beats: BEATS_FOR_VALUE[value] };
}

function parseMelody(text: string, beatsPerBar = 4): PieceNote[] {
  const bars = text.split('|').map((bar) => bar.trim().split(/\s+/).map(parseNote));
  bars.forEach((bar, i) => {
    const sum = bar.reduce((total, n) => total + n.beats, 0);
    if (sum !== beatsPerBar) throw new Error(`Takt ${i + 1} hat ${sum} statt ${beatsPerBar} Schläge: ${text}`);
  });
  return bars.flat();
}

// ---------------------------------------------------------------------------
// Bekannte Melodien – alle gemeinfrei.
// Nur die Melodie, selbst notiert und nach C- bzw. G-Dur transponiert; kein modernes
// Arrangement. Gemeinfrei heißt: Volksweise ohne bekannten Urheber oder Komponist/Texter
// seit mehr als 70 Jahren tot (§ 64 UrhG). Belege: jeweilige Wikipedia-Artikel.
// ---------------------------------------------------------------------------

const KNOWN: Piece[] = [
  {
    id: 'entchen',
    title: 'Alle meine Entchen',
    description: 'Fünf Töne aufwärts, dann gemütlich wieder hinunter.',
    level: 1,
    kind: 'known',
    origin: 'Volkslied, 19. Jh., Urheber unbekannt',
    beatsPerBar: 4,
    notes: parseMelody(
      'C4 D4 E4 F4 | G4/2 G4/2 | A4 A4 A4 A4 | G4/1 | A4 A4 A4 A4 | G4/1 | F4 F4 F4 F4 | E4/2 E4/2 | D4 D4 D4 D4 | C4/1'
    )
  },
  {
    id: 'haenschen',
    title: 'Hänschen klein',
    description: 'Kleine Schritte und Terzen in der tiefen Lage.',
    level: 1,
    kind: 'known',
    origin: 'Volksweise, Text Franz Wiedemann (†1882)',
    beatsPerBar: 4,
    notes: parseMelody(
      'G4 E4 E4/2 | F4 D4 D4/2 | C4 D4 E4 F4 | G4 G4 G4/2 | G4 E4 E4/2 | F4 D4 D4/2 | C4 E4 G4 G4 | C4/1'
    )
  },
  {
    id: 'hot-cross-buns',
    title: 'Hot Cross Buns',
    description: 'Nur drei Töne: H, A, G. Ideal zum Warmwerden.',
    level: 1,
    kind: 'known',
    origin: 'Englisches Volkslied, 18. Jh. (Achtel vereinfacht zu Vierteln)',
    beatsPerBar: 4,
    notes: parseMelody('H4 A4 G4/2 | H4 A4 G4/2 | G4 G4 G4 G4 | A4 A4 A4 A4 | H4 A4 G4/2')
  },
  {
    id: 'freude',
    title: 'Freude, schöner Götterfunken',
    description: 'Das Thema aus Beethovens 9. Sinfonie – fast nur Tonschritte.',
    level: 2,
    kind: 'known',
    origin: 'Ludwig van Beethoven (†1827), Text Friedrich Schiller (†1805) (punktierte Viertel vereinfacht)',
    beatsPerBar: 4,
    notes: parseMelody(
      'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4 D4 D4/2 | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4 C4 C4/2'
    )
  },
  {
    id: 'weihnachtsmann',
    title: 'Morgen kommt der Weihnachtsmann',
    description: 'Viele wiederholte Töne – kurz absetzen nicht vergessen.',
    level: 2,
    kind: 'known',
    origin: 'Französische Volksweise (1761), Text Hoffmann von Fallersleben (†1874)',
    beatsPerBar: 4,
    notes: parseMelody(
      'C4 C4 G4 G4 | A4 A4 G4/2 | F4 F4 E4 E4 | D4 D4 C4/2 | G4 G4 F4 F4 | E4 E4 D4/2 | G4 G4 F4 F4 | E4 E4 D4/2 | C4 C4 G4 G4 | A4 A4 G4/2 | F4 F4 E4 E4 | D4 D4 C4/2'
    )
  },
  {
    id: 'mary',
    title: 'Mary Had a Little Lamb',
    description: 'In G-Dur, mit einem kurzen Ausflug zum D über die Oktavklappe.',
    level: 2,
    kind: 'known',
    origin: 'Amerikanische Volksweise, Text Sarah Josepha Hale (†1879)',
    beatsPerBar: 4,
    notes: parseMelody(
      'H4 A4 G4 A4 | H4 H4 H4/2 | A4 A4 A4/2 | H4 D5 D5/2 | H4 A4 G4 A4 | H4 H4 H4 H4 | A4 A4 H4 A4 | G4/1'
    )
  },
  {
    id: 'au-clair',
    title: 'Au clair de la lune',
    description: 'Französisches Abendlied, pendelt um C und D über die Oktavklappe.',
    level: 2,
    kind: 'known',
    origin: 'Französisches Volkslied, 18. Jh., Urheber unbekannt',
    beatsPerBar: 4,
    notes: parseMelody(
      'C5 C5 C5 D5 | E5/2 D5/2 | C5 E5 D5 D5 | C5/1 | C5 C5 C5 D5 | E5/2 D5/2 | C5 E5 D5 D5 | C5/1 | D5 D5 D5 D5 | A4/2 A4/2 | D5 C5 H4 A4 | G4/1 | C5 C5 C5 D5 | E5/2 D5/2 | C5 E5 D5 D5 | C5/1'
    )
  },
  {
    id: 'aura-lee',
    title: 'Aura Lee',
    description: 'Ruhige Ballade mit Quartsprung zum Anfang und Wechseln über die Klappe.',
    level: 3,
    kind: 'known',
    origin: 'George R. Poulton (†1867), 1861',
    beatsPerBar: 4,
    notes: parseMelody(
      'G4 C5 H4 C5 | D5 A4 D5/2 | C5 H4 A4 H4 | C5/1 | G4 C5 H4 C5 | D5 A4 D5/2 | C5 H4 A4 H4 | C5/1'
    )
  }
];

// ---------------------------------------------------------------------------
// Eigene Melodien (Claude). Bauplan jeder Melodie, 8 Takte:
//   Takt 1–4 "Frage": Motiv, Variation, endet offen (nicht auf dem Grundton).
//   Takt 5–8 "Antwort": Motiv kehrt wieder, steigt zum Höhepunkt (Takt 6),
//   und löst sich zum Grundton auf. Halbe/Ganze nur an Phrasenenden.
// ---------------------------------------------------------------------------

const OWN: Piece[] = [
  {
    id: 'spaziergang',
    title: 'Spaziergang',
    description: 'G bis C ohne Oktavklappe. Motiv G-A-H-G, Höhepunkt auf dem C.',
    level: 1,
    kind: 'own',
    beatsPerBar: 4,
    notes: parseMelody('G4 A4 H4 G4 | A4 H4 C5/2 | H4 A4 G4 A4 | H4/2 A4/2 | G4 A4 H4 G4 | A4 H4 C5/2 | H4 C5 A4 H4 | G4/1')
  },
  {
    id: 'kellertreppe',
    title: 'Kellertreppe',
    description: 'Die tiefe Lage von C bis A, in Terzen auf und ab.',
    level: 1,
    kind: 'own',
    beatsPerBar: 4,
    notes: parseMelody('C4 E4 D4 F4 | E4 G4 F4 D4 | E4 F4 G4 E4 | D4/1 | C4 E4 D4 F4 | E4 G4 F4 A4 | G4 E4 F4 D4 | C4/1')
  },
  {
    id: 'abendlied',
    title: 'Abendlied',
    description: 'Ein Dreiklang-Motiv, das sich am Ende bis zum C hinaufschwingt.',
    level: 2,
    kind: 'own',
    beatsPerBar: 4,
    notes: parseMelody('C4 E4 G4 E4 | F4 A4 G4/2 | E4 G4 F4 D4 | E4/2 D4/2 | C4 E4 G4 E4 | F4 A4 C5/2 | H4 G4 F4 D4 | C4/1')
  },
  {
    id: 'oktavklappe',
    title: 'Über die Klappe',
    description: 'Von G hinauf bis E, mit vielen Wechseln über die Oktavklappe (C ↔ D).',
    level: 2,
    kind: 'own',
    beatsPerBar: 4,
    notes: parseMelody('G4 H4 C5 D5 | C5 H4 A4/2 | H4 C5 D5 E5 | D5/1 | G4 H4 C5 D5 | C5 E5 D5 C5 | H4 D5 C5 A4 | G4/1')
  },
  {
    id: 'bergauf',
    title: 'Bergauf und bergab',
    description: 'Hohe Lage: Dreiklang hinauf bis zum Gipfel C6 und wieder hinunter.',
    level: 3,
    kind: 'own',
    beatsPerBar: 4,
    notes: parseMelody('C5 E5 G5 E5 | F5 A5 G5/2 | E5 G5 F5 D5 | G5/1 | C5 E5 G5 C6 | H5 A5 G5 E5 | F5 A5 E5 D5 | C5/1')
  }
];

export const KNOWN_PIECES = KNOWN;
export const OWN_PIECES = OWN;
export const PIECES: Piece[] = [...KNOWN, ...OWN];
