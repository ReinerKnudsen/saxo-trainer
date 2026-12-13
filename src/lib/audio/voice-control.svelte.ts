// Sprachsteuerung per Web Speech API (SpeechRecognition) – nur für die Melodie-Seite.
//
// DATENSCHUTZ-AUSNAHME: Anders als der Rest der App wertet der Browser das Mikrofon-Audio hier über
// einen Spracherkennungsdienst aus (auf dem iPad: Apple). Deshalb ist die Funktion standardmäßig aus
// und wird in Chromium nur angeboten, wenn die Erkennung auf dem Gerät läuft (`processLocally`),
// damit nie Audio an Google geht.
//
// Die Klasse folgt dem Muster von `PitchDetector`: reaktive Felder für die Anzeige, ein Callback für die Logik.

import { parseVoiceCommand, type VoiceCommand } from './voice-commands';

// Minimale Typen: lib.dom enthält SpeechRecognition nicht zuverlässig.
type RecognitionResult = { 0: { transcript: string }; length: number };
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  processLocally?: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
};
type RecognitionConstructor = new () => Recognition;

/** Sprache der Erkennung. */
const RECOGNITION_LANG = 'de-DE';
/** Endet die Erkennung öfter als so oft innerhalb des Zeitfensters, geben wir auf (keine Endlosschleife). */
const MAX_RESTARTS = 5;
/** Zeitfenster in ms für die Neustart-Zählung. */
const RESTART_WINDOW_MS = 10_000;

function recognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, RecognitionConstructor | undefined>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export class VoiceControl {
  /** Gibt es Spracherkennung, die kein Audio an Google schickt? */
  static get isSupported(): boolean {
    const Ctor = recognitionConstructor();
    if (!Ctor) return false;
    // Chromium schickt Audio standardmäßig an Google – nur mit Erkennung auf dem Gerät erlaubt.
    if ('userAgentData' in navigator) {
      try {
        return 'processLocally' in new Ctor();
      } catch {
        return false;
      }
    }
    return true; // Safari/WebKit (auch Chrome auf dem iPad)
  }

  isListening = $state(false);
  errorMessage = $state('');
  /** Wird aufgerufen, wenn ein Befehl erkannt wurde. */
  onCommand: ((command: VoiceCommand) => void) | null = null;

  #recognition: Recognition | null = null;
  #wanted = false;
  #restarts: number[] = [];

  start() {
    if (this.#wanted) return;
    const Ctor = recognitionConstructor();
    if (!Ctor) return;
    this.#wanted = true;
    this.errorMessage = '';
    this.#restarts = [];
    this.#begin(Ctor);
  }

  stop() {
    this.#wanted = false;
    this.isListening = false;
    const r = this.#recognition;
    this.#recognition = null;
    if (r) {
      r.onresult = r.onerror = r.onend = null;
      try {
        r.abort();
      } catch {
        /* schon beendet */
      }
    }
  }

  #begin(Ctor: RecognitionConstructor) {
    const r = new Ctor();
    r.lang = RECOGNITION_LANG;
    r.continuous = true;
    r.interimResults = true;
    if ('processLocally' in r) r.processLocally = true;
    let handled = false; // jeden Befehl nur einmal auswerten
    r.onresult = (e) => {
      if (handled) return;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const command = parseVoiceCommand(e.results[i][0].transcript);
        if (!command) continue;
        handled = true;
        this.onCommand?.(command);
        // Erkennung neu beginnen, damit der alte Text nicht noch einmal zählt (onend startet neu).
        try {
          r.abort();
        } catch {
          /* ignorieren */
        }
        return;
      }
    };
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        this.errorMessage = 'Sprachsteuerung nicht erlaubt: Bitte Spracherkennung und Mikrofon freigeben.';
        this.stop();
      }
    };
    r.onend = () => {
      if (!this.#wanted) return;
      const now = Date.now();
      this.#restarts = this.#restarts.filter((t) => now - t < RESTART_WINDOW_MS);
      this.#restarts.push(now);
      if (this.#restarts.length > MAX_RESTARTS) {
        this.errorMessage = 'Die Sprachsteuerung ist ausgefallen. Bitte Option aus- und wieder einschalten.';
        this.stop();
        return;
      }
      this.#begin(Ctor);
    };
    this.#recognition = r;
    try {
      r.start();
      this.isListening = true;
    } catch {
      this.errorMessage = 'Die Sprachsteuerung konnte nicht gestartet werden.';
      this.stop();
    }
  }
}
