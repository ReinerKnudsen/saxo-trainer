// Trainingsrunde v0.2: "Zeige eine Note – spiele sie – Treffer oder nicht".
//
// Ablauf einer Aufgabe (ein "Trial"):
//   1. Note erscheint, Uhr läuft (TIME_LIMIT_MS).
//   2. Der Detektor meldet ~11×/s den erkannten Ton.
//   3. Wird die richtige Note HOLD_MS lang am Stück gehalten → Treffer.
//      (Halten statt "einmal kurz erkannt", damit ein zufälliger Durchgangston beim
//      Suchen des Griffs nicht als Treffer zählt.)
//   4. Uhr abgelaufen → Fehler. Die Note wird gemerkt und kommt in Kürze erneut.
//   5. Kurze Rückmeldung (FEEDBACK_MS), dann nächste Note.
//
// Bewusst noch NICHT drin (kommt in späteren Versionen):
//   - adaptive Schwierigkeit / kürzere Zeit
//   - Notenwahl anhand des Lernprofils (die Ergebnisse werden aber schon über
//     `onResult` gemeldet und von der Seite in IndexedDB gespeichert)
//   - Notenfolgen, Vorzeichen

import type { Reading } from '$lib/audio/pitch-detector.svelte';
import { naturalNotesBetween, type WrittenNote } from '$lib/music/notes';

/** Zeit pro Note. Laut Idee: am Anfang 5 Sekunden. */
export const TIME_LIMIT_MS = 5000;
/** So lange muss der richtige Ton stabil klingen, damit er zählt. */
const HOLD_MS = 300;
/** Dauer der grünen/roten Rückmeldung vor der nächsten Note. */
const FEEDBACK_MS = 1200;
/** Eine verfehlte Note kommt nach so vielen anderen Noten wieder. */
const RETRY_AFTER = 3;

/**
 * Übungsbereich (notiert): tiefes C (C4) bis C6 – nur Stammtöne.
 * Das tiefe B/H und die Palm-Keys (ab D6) lassen wir für den Anfang weg.
 */
export const PRACTICE_NOTES: WrittenNote[] = naturalNotesBetween(60, 84);

export type Phase = 'idle' | 'playing' | 'hit' | 'miss';

export type TrialResult = {
  target: WrittenNote;
  hit: boolean;
  /** Zeit bis zum Treffer (inkl. Haltezeit), nur bei Treffer. */
  reactionMs: number | null;
  /** Bei Fehler: welcher Ton zuletzt stabil gehört wurde (hilft beim Verstehen des Fehlers). */
  lastHeard: Reading | null;
};

export class TrainingSession {
  phase = $state<Phase>('idle');
  target = $state<WrittenNote | null>(null);
  /** Verbleibende Zeit in ms – für die Countdown-Anzeige. */
  remainingMs = $state(TIME_LIMIT_MS);
  hits = $state(0);
  misses = $state(0);
  lastResult = $state<TrialResult | null>(null);

  /**
   * Wird nach jeder Aufgabe mit dem Ergebnis aufgerufen. Die Session selbst speichert
   * nichts – so bleibt sie unabhängig davon, wo und wie Ergebnisse abgelegt werden.
   */
  onResult: ((result: TrialResult) => void) | null = null;

  /** Wie lange die aktuelle Note schon angezeigt wird. Reaktiv, weil `remainingMs` es ist. */
  get elapsedMs() {
    return TIME_LIMIT_MS - this.remainingMs;
  }

  #trialStart = 0;
  #holdStart: number | null = null;
  #lastHeard: Reading | null = null;
  #trialCount = 0;
  /** Warteschlange verfehlter Noten: fällig, sobald #trialCount >= dueAt. */
  #retryQueue: { note: WrittenNote; dueAt: number }[] = [];
  #timer: ReturnType<typeof setInterval> | null = null;
  #feedbackTimeout: ReturnType<typeof setTimeout> | null = null;

  start() {
    this.hits = 0;
    this.misses = 0;
    this.#trialCount = 0;
    this.#retryQueue = [];
    this.lastResult = null;
    this.#nextTrial();
    // Eigener Takt für den Countdown, unabhängig vom Mikrofon – die Uhr soll auch
    // bei Stille weiterlaufen.
    this.#timer = setInterval(() => this.#tick(performance.now()), 50);
  }

  stop() {
    if (this.#timer) clearInterval(this.#timer);
    if (this.#feedbackTimeout) clearTimeout(this.#feedbackTimeout);
    this.#timer = null;
    this.#feedbackTimeout = null;
    this.phase = 'idle';
    this.target = null;
  }

  /**
   * Vom PitchDetector bei jeder Messung aufgerufen.
   * `timeMs` stammt aus requestAnimationFrame und ist mit performance.now() vergleichbar.
   */
  handleReading(reading: Reading | null, timeMs: number) {
    if (this.phase !== 'playing' || !this.target) return;
    if (reading) this.#lastHeard = reading;

    // Exakter Vergleich der notierten MIDI-Nummer: richtige Note UND richtige Oktave.
    // Die Intonation (Cent) zählt in v0.2 noch nicht – ±50 Cent landen alle auf demselben Halbton.
    const isTarget = reading !== null && reading.writtenMidi === this.target.midi;
    if (!isTarget) {
      this.#holdStart = null;
      return;
    }
    this.#holdStart ??= timeMs;
    if (timeMs - this.#holdStart >= HOLD_MS) this.#finishTrial(true, timeMs);
  }

  #tick(now: number) {
    if (this.phase !== 'playing') return;
    this.remainingMs = Math.max(0, TIME_LIMIT_MS - (now - this.#trialStart));
    if (this.remainingMs === 0) this.#finishTrial(false, now);
  }

  #finishTrial(hit: boolean, now: number) {
    const target = this.target!;
    this.lastResult = {
      target,
      hit,
      reactionMs: hit ? Math.round(now - this.#trialStart) : null,
      lastHeard: hit ? null : this.#lastHeard
    };
    this.onResult?.(this.lastResult);
    if (hit) {
      this.hits++;
    } else {
      this.misses++;
      this.#retryQueue.push({ note: target, dueAt: this.#trialCount + RETRY_AFTER });
    }
    this.phase = hit ? 'hit' : 'miss';
    this.#feedbackTimeout = setTimeout(() => this.#nextTrial(), FEEDBACK_MS);
  }

  #nextTrial() {
    this.#trialCount++;
    this.target = this.#pickNote();
    this.#trialStart = performance.now();
    this.#holdStart = null;
    this.#lastHeard = null;
    this.remainingMs = TIME_LIMIT_MS;
    this.phase = 'playing';
  }

  /** Fällige Wiederholung hat Vorrang, sonst Zufall – aber nie zweimal dieselbe Note hintereinander. */
  #pickNote(): WrittenNote {
    const previous = this.target;
    const dueIndex = this.#retryQueue.findIndex(
      (entry) => entry.dueAt <= this.#trialCount && entry.note.midi !== previous?.midi
    );
    if (dueIndex !== -1) return this.#retryQueue.splice(dueIndex, 1)[0].note;

    const candidates = PRACTICE_NOTES.filter((n) => n.midi !== previous?.midi);
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
}
