// Auswertung: Trefferquote pro Note und Einstufung in vier Stufen.
// Reine Funktionen ohne Browser-Zugriff – leicht zu verstehen und zu testen.
//
// Beispiel: G4 wurde 10-mal gezeigt, 9-mal getroffen → Quote 0,9 → "gut" (gelb).
// Ø-Zeit zählt nur Treffer: Treffer mit 1800, 2200, 2600 ms → 2200 ms; Fehlversuche bleiben außen vor.

import type { WrittenNote } from '$lib/music/notes';
import type { Attempt } from './results-store';

export type Mastery = 'excellent' | 'good' | 'medium' | 'weak' | 'poor' | 'unplayed';

type MasteryDisplay = {
  label: string;
  range: string;
  color: string;
  /** Hohle Note (nur Umriss) statt gefüllter – für "noch nie geübt". */
  hollow?: boolean;
};

/** Anzeige pro Stufe. Reihenfolge = Reihenfolge in der Legende. */
export const MASTERY_INFO: Record<Mastery, MasteryDisplay> = {
  excellent: { label: 'Sehr gut', range: '95–100 %', color: '#46d49a' },
  good: { label: 'Gut', range: '65–94 %', color: '#f5d34f' },
  medium: { label: 'Mittelmäßig', range: '45–64 %', color: '#9aa7b8' },
  weak: { label: 'Schlecht', range: '20–44 %', color: '#f59a42' },
  poor: { label: 'Sehr schlecht', range: '< 20 %', color: '#ff5a4f' },
  unplayed: { label: 'Noch nicht geübt', range: '–', color: '#9aa7b8', hollow: true }
};

/**
 * Quote zwischen 0 und 1 → Stufe. `null` heißt: noch nie gespielt.
 * Die Schwellen sind jeweils die Untergrenze der Stufe, von oben nach unten geprüft:
 * 0,95 → sehr gut, 0,94 → gut, 0,5 → mittelmäßig …
 */
export function masteryFor(rate: number | null): Mastery {
  if (rate === null) return 'unplayed';
  if (rate >= 0.95) return 'excellent';
  if (rate >= 0.65) return 'good';
  if (rate >= 0.45) return 'medium';
  if (rate >= 0.2) return 'weak';
  return 'poor';
}

export type NoteStats = {
  note: WrittenNote;
  played: number;
  hits: number;
  /** Trefferquote 0–1, `null` wenn die Note noch nie dran war. */
  rate: number | null;
  mastery: Mastery;
  /** Mittlere Reaktionszeit der Treffer in ms, `null` wenn kein Treffer eine Zeit hat. */
  avgReactionMs: number | null;
};

/** Zählt für jede Übungsnote, wie oft sie dran war und wie oft sie getroffen wurde. */
export function statsPerNote(notes: WrittenNote[], attempts: Attempt[]): NoteStats[] {
  return notes.map((note) => {
    const forNote = attempts.filter((a) => a.midi === note.midi);
    const hits = forNote.filter((a) => a.hit).length;
    const rate = forNote.length ? hits / forNote.length : null;
    const times = forNote
      .filter((a) => a.hit && typeof a.reactionMs === 'number')
      .map((a) => a.reactionMs as number);
    const avgReactionMs = times.length ? times.reduce((sum, t) => sum + t, 0) / times.length : null;
    return { note, played: forNote.length, hits, rate, mastery: masteryFor(rate), avgReactionMs };
  });
}
