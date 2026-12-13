// Mikrofon + laufende Tonhöhenerkennung als wiederverwendbare Klasse.
//
// Svelte-5-Hinweis: Die Dateiendung `.svelte.ts` erlaubt "Runes" wie `$state` auch
// außerhalb von Komponenten. Felder mit `$state` sind reaktiv: Wenn sich `detector.level`
// ändert, aktualisiert sich jede Komponente, die es anzeigt, automatisch.
//
// Zwei Wege, an die Ergebnisse zu kommen:
//  1. Reaktive Felder (`reading`, `level`, `clarity`) – für die Anzeige.
//  2. Callback `onReading` – für Logik, die bei JEDER Messung etwas tun muss
//     (z. B. der Trainer, der misst, wie lange der richtige Ton gehalten wird).

import { rms, yinPitch } from './yin';
import { noteName, octaveOf, writtenMidiFromFrequency } from '$lib/music/notes';

/** Ein stabil erkannter Ton, bereits in notierte Tonhöhe (Tenorsax) umgerechnet. */
export type Reading = {
  /** Klingende Frequenz in Hz (was das Mikro hört). */
  frequency: number;
  /** Notierte MIDI-Nummer, auf den nächsten Halbton gerundet. */
  writtenMidi: number;
  /** Abweichung vom gerundeten Halbton in Cent (-50..+50). Positiv = zu hoch. */
  cents: number;
  name: string;
  octave: number;
};

/** Wie oft pro Sekunde wir analysieren. ~11×/s reicht und schont den Akku. */
const ANALYSIS_INTERVAL_MS = 90;
/** Zwei aufeinanderfolgende Messungen innerhalb dieser Cent-Spanne gelten als "derselbe Ton". */
const SAME_NOTE_CENTS = 90;
/** So viele übereinstimmende Messungen braucht es, bevor wir einen Ton melden. */
const STABLE_READINGS_REQUIRED = 2;
/** Faktor, mit dem der RMS-Wert für die Pegelanzeige (0..1) verstärkt wird. */
const LEVEL_DISPLAY_GAIN = 8;
/**
 * Standard-Stilleschwelle als Anzeige-Pegel (0..1). 0.02 = 2 % auf der Pegelanzeige.
 * YIN selbst ist lautstärkeunabhängig – die Schwelle filtert nur Raumrauschen weg.
 * Unsichere Messungen fängt danach YIN (Eindeutigkeit) und die Stabilitätsprüfung ab.
 */
export const DEFAULT_MIN_LEVEL = 0.02;

export class PitchDetector {
  isRunning = $state(false);
  isStarting = $state(false);
  errorMessage = $state('');
  /** Aktuell stabil erkannter Ton oder null (Stille / unsicher). */
  reading = $state<Reading | null>(null);
  /** Eingangspegel 0..1 für die Anzeige. */
  level = $state(0);
  /** Eindeutigkeit der letzten Messung 0..1. */
  clarity = $state(0);
  /** Unter diesem Pegel (gleiche Skala wie `level`) gilt das Signal als Stille. */
  minLevel = $state(DEFAULT_MIN_LEVEL);

  /** Wird bei jeder Analyse aufgerufen – auch mit null, wenn gerade kein Ton erkannt wird. */
  onReading: ((reading: Reading | null, timeMs: number) => void) | null = null;

  // Interne Web-Audio-Objekte – nicht reaktiv, weil die Oberfläche sie nicht anzeigt.
  #audioContext: AudioContext | null = null;
  #stream: MediaStream | null = null;
  #source: MediaStreamAudioSourceNode | null = null;
  #analyser: AnalyserNode | null = null;
  #samples: Float32Array<ArrayBuffer> | null = null;
  #animationFrame = 0;
  #lastAnalysis = 0;
  #stableFrequency: number | null = null;
  #stableCount = 0;

  async start() {
    if (this.isRunning || this.isStarting) return;
    this.errorMessage = '';
    this.isStarting = true;
    try {
      // Safari erlaubt das Mikrofon nur über HTTPS (oder localhost). Ohne sicheren
      // Kontext existiert navigator.mediaDevices gar nicht.
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Kein Mikrofonzugriff möglich. Läuft die Seite über HTTPS?');
      }
      // Echo-/Rauschunterdrückung und automatische Lautstärke würden den Saxophonklang
      // verfälschen (und leise Töne "wegregeln") – daher aus.
      this.#stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
      });
      this.#audioContext = new AudioContext();
      // iOS startet den AudioContext oft "suspended" – resume() muss nach einem Tap passieren,
      // deshalb wird start() nur aus einem Button-Klick aufgerufen.
      if (this.#audioContext.state === 'suspended') await this.#audioContext.resume();
      this.#source = this.#audioContext.createMediaStreamSource(this.#stream);
      this.#analyser = this.#audioContext.createAnalyser();
      // 8192 Samples ≈ 170 ms bei 48 kHz: lang genug für tiefe Töne (tiefes B♭ klingend ≈ 104 Hz).
      this.#analyser.fftSize = 8192;
      this.#analyser.smoothingTimeConstant = 0;
      this.#samples = new Float32Array(this.#analyser.fftSize) as Float32Array<ArrayBuffer>;
      this.#source.connect(this.#analyser);
      this.#resetStability();
      this.isRunning = true;
      this.#animationFrame = requestAnimationFrame(this.#analyze);
    } catch (error) {
      this.errorMessage = error instanceof Error ? error.message : 'Mikrofon konnte nicht gestartet werden.';
      await this.stop();
    } finally {
      this.isStarting = false;
    }
  }

  async stop() {
    this.isRunning = false;
    cancelAnimationFrame(this.#animationFrame);
    this.#stream?.getTracks().forEach((track) => track.stop());
    this.#source?.disconnect();
    this.#analyser?.disconnect();
    const ctx = this.#audioContext;
    this.#stream = null;
    this.#source = null;
    this.#analyser = null;
    this.#samples = null;
    this.#audioContext = null;
    this.level = 0;
    this.clarity = 0;
    this.reading = null;
    if (ctx && ctx.state !== 'closed') await ctx.close();
  }

  #resetStability() {
    this.#stableFrequency = null;
    this.#stableCount = 0;
  }

  // Pfeilfunktion, damit `this` stimmt, wenn requestAnimationFrame sie aufruft.
  // requestAnimationFrame läuft ~60×/s; wir analysieren aber nur alle ANALYSIS_INTERVAL_MS.
  #analyze = (timestamp: number) => {
    if (!this.isRunning || !this.#analyser || !this.#samples || !this.#audioContext) return;
    this.#animationFrame = requestAnimationFrame(this.#analyze);
    if (timestamp - this.#lastAnalysis < ANALYSIS_INTERVAL_MS) return;
    this.#lastAnalysis = timestamp;

    this.#analyser.getFloatTimeDomainData(this.#samples);
    this.level = Math.min(1, rms(this.#samples) * LEVEL_DISPLAY_GAIN);

    const isSilence = this.level < this.minLevel;
    const result = isSilence ? null : yinPitch(this.#samples, this.#audioContext.sampleRate);
    if (!result) {
      this.clarity = 0;
      this.#resetStability();
      this.#publish(null, timestamp);
      return;
    }
    this.clarity = result.clarity;

    // Glättung gegen Ausreißer: Beim Anblasen und bei Tonwechseln liefert YIN kurz
    // falsche Werte (oft Oktavsprünge). Wir melden einen Ton erst, wenn mehrere
    // Messungen nah beieinander liegen, und mitteln dann sanft.
    const stable = this.#stableFrequency;
    if (stable !== null && Math.abs(1200 * Math.log2(result.frequency / stable)) < SAME_NOTE_CENTS) {
      this.#stableCount++;
      this.#stableFrequency = stable * 0.65 + result.frequency * 0.35;
    } else {
      this.#stableFrequency = result.frequency;
      this.#stableCount = 1;
    }

    if (this.#stableCount < STABLE_READINGS_REQUIRED || this.#stableFrequency === null) {
      this.#publish(null, timestamp);
      return;
    }

    const midiFloat = writtenMidiFromFrequency(this.#stableFrequency);
    const writtenMidi = Math.round(midiFloat);
    this.#publish(
      {
        frequency: this.#stableFrequency,
        writtenMidi,
        cents: Math.round((midiFloat - writtenMidi) * 100),
        name: noteName(writtenMidi),
        octave: octaveOf(writtenMidi)
      },
      timestamp
    );
  };

  #publish(reading: Reading | null, timeMs: number) {
    this.reading = reading;
    this.onReading?.(reading, timeMs);
  }
}
