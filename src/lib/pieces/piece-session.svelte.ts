// Ein Stück durchspielen: Du bestimmst das Tempo, jeder Ton zählt sofort.
//
// Ablauf: Jeder neu gespielte Ton wird der aktuellen Note der Melodie zugeordnet –
// egal ob richtig oder falsch – und danach ist die nächste Note dran.
// Herantasten geht also nicht: Der erste Ton, den du spielst, ist deine Antwort.
//
// Was ist ein "neuer Ton"? Ein Ton, der TONE_MS lang stabil klingt und sich vom
// zuletzt gewerteten unterscheidet – oder derselbe Ton nach einer Pause/Absetzen.
// TONE_MS filtert nur kurze Zwischentöne beim Griffwechsel heraus.
//
// Beispiel: Melodie G4 A4 H4. Du spielst G4 (grün), dann C5 statt A4 (rot, gehört: C5),
// dann H4 (grün). Ergebnis: 2 von 3.
//
// Gespeichert wird jeder Durchgang (Entscheidung 2026-12-13, vorher: gar nicht): Am Ende oder
// beim Abbrechen meldet `onRunEnd` den Durchgang Note für Note, damit die App später Problemstellen
// findet. Die Noten-Statistik bleibt unberührt – Durchgänge liegen getrennt in `pieceRuns`.
// Ein Durchgang ohne gewertete Note wird nicht gemeldet, und jeder höchstens einmal.

import type { Reading } from '$lib/audio/pitch-detector.svelte';
import { writtenNoteFromMidi, type WrittenNote } from '$lib/music/notes';
import type { Piece } from './pieces';
import { buildPieceRun, type PieceRun } from './piece-run';

/** So lange muss ein Ton stabil klingen, bis er gewertet wird (Annahme, beim Üben nachjustieren). */
const TONE_MS = 150;

export type NoteStatus = 'pending' | 'hit' | 'miss';
export type PiecePhase = 'idle' | 'listening' | 'done';

export class PieceSession {
  phase = $state<PiecePhase>('idle');
  /** Index der Note, die als Nächstes gespielt werden soll. */
  index = $state(0);
  statuses = $state<NoteStatus[]>([]);
  /** Bei Fehlern: welcher Ton stattdessen gehört wurde. */
  heard = $state<(WrittenNote | null)[]>([]);

  /** Wird einmal pro Durchgang aufgerufen, wenn er endet (fertig oder abgebrochen) und Noten gewertet wurden. */
  onRunEnd?: (run: PieceRun) => void;

  #notes: WrittenNote[] = [];
  #pieceId = '';
  #startedAt = 0;
  /** Läuft ein Durchgang, der noch nicht gemeldet wurde? Verhindert doppelte Datensätze. */
  #runOpen = false;
  /** Gehörter Ton je Note, auch bei Treffern (für die Speicherung, nicht für die Anzeige). */
  heardMidi: (number | null)[] = [];
  /** Ton, der gerade am Stück klingt, und seit wann. */
  #holdMidi: number | null = null;
  #holdStart = 0;
  /**
   * Der zuletzt gewertete Ton. Solange er weiterklingt, wird er ignoriert –
   * sonst würde sein Nachklang sofort als (falsche) nächste Note zählen.
   */
  #blockedMidi: number | null = null;

  get hits() {
    return this.statuses.filter((s) => s === 'hit').length;
  }
  get misses() {
    return this.statuses.filter((s) => s === 'miss').length;
  }
  /** Fertig und alles richtig. */
  get isPerfect() {
    return this.phase === 'done' && this.misses === 0;
  }

  /** Stück auswählen: alles zurücksetzen, noch nicht zuhören. */
  load(piece: Piece) {
    this.#endRun();
    this.#notes = piece.notes;
    this.#pieceId = piece.id;
    this.phase = 'idle';
    this.#reset();
  }

  start() {
    this.#endRun(); // "Nochmal" mitten in der Runde
    this.#reset();
    this.#startedAt = Date.now();
    this.#runOpen = true;
    this.phase = 'listening';
  }

  stop() {
    this.#endRun();
    this.phase = 'idle';
  }

  /** Meldet den laufenden Durchgang (höchstens einmal) an `onRunEnd`. */
  #endRun() {
    if (!this.#runOpen) return;
    this.#runOpen = false;
    const run = buildPieceRun({
      pieceId: this.#pieceId,
      expectedMidi: this.#notes.map((n) => n.midi),
      statuses: this.statuses,
      heardMidi: this.heardMidi,
      startedAt: this.#startedAt,
      endedAt: Date.now()
    });
    if (run) this.onRunEnd?.(run);
  }

  /** Vom PitchDetector bei jeder Messung aufgerufen (~11×/s). */
  handleReading(reading: Reading | null, timeMs: number) {
    if (this.phase !== 'listening') return;
    const midi = reading?.writtenMidi ?? null;

    // Sperre aufheben, sobald der alte Ton aufhört oder ein anderer kommt.
    if (this.#blockedMidi !== null && midi !== this.#blockedMidi) this.#blockedMidi = null;
    if (midi === null || midi === this.#blockedMidi) {
      this.#holdMidi = null;
      return;
    }

    if (midi !== this.#holdMidi) {
      this.#holdMidi = midi;
      this.#holdStart = timeMs;
      return;
    }

    if (timeMs - this.#holdStart >= TONE_MS) this.#finishNote(midi === this.#notes[this.index].midi, midi);
  }

  #finishNote(hit: boolean, midi: number) {
    this.statuses[this.index] = hit ? 'hit' : 'miss';
    this.heard[this.index] = hit ? null : writtenNoteFromMidi(midi);
    this.heardMidi[this.index] = midi;
    this.#blockedMidi = midi;
    this.#holdMidi = null;
    this.index++;
    if (this.index >= this.#notes.length) {
      this.phase = 'done';
      this.#endRun();
    }
  }

  #reset() {
    this.index = 0;
    this.statuses = this.#notes.map(() => 'pending');
    this.heard = this.#notes.map(() => null);
    this.heardMidi = this.#notes.map(() => null);
    this.#holdMidi = null;
    this.#blockedMidi = null;
  }
}
