// Spielt eine Melodie über die Lautsprecher vor (Web Audio API, alles lokal).
//
// Wichtig: Die Noten sind NOTIERT (Tenorsax). Vorgespielt wird die KLINGENDE Tonhöhe,
// also eine große None tiefer – so klingt es genau wie auf deinem Saxophon.
// Beispiel: notiert C5 → klingend B♭3 (≈ 233 Hz).
//
// Klang: Sägezahn durch einen Tiefpass – weich und etwas "blasinstrumentig".
// Ein echter Saxophonklang wäre eine spätere Verbesserung.

import { midiToFrequency, TENOR_SAX_TRANSPOSITION } from '$lib/music/notes';

/** Was der Player braucht: notierte Tonhöhe und Länge in Schlägen (Viertel = 1). */
type PlayableNote = { midi: number; beats: number };

export const DEFAULT_BPM = 90;
const VOLUME = 0.22;

export class MelodyPlayer {
  isPlaying = $state(false);
  /** Index der Note, die gerade klingt – zum Hervorheben im Notenbild. */
  currentIndex = $state<number | null>(null);

  #context: AudioContext | null = null;
  #oscillators: OscillatorNode[] = [];
  #timeouts: ReturnType<typeof setTimeout>[] = [];

  /** Muss aus einem Tap heraus aufgerufen werden (iOS gibt Audio sonst nicht frei). */
  async play(notes: PlayableNote[], bpm = DEFAULT_BPM) {
    this.stop();
    this.#context ??= new AudioContext();
    const ctx = this.#context;
    if (ctx.state === 'suspended') await ctx.resume();

    const beat = 60 / bpm;
    const startAt = ctx.currentTime + 0.15;
    this.isPlaying = true;

    let time = startAt;
    notes.forEach((note, i) => {
      const length = note.beats * beat;
      // Kurze Lücke vor der nächsten Note, damit wiederholte Töne getrennt klingen.
      this.#scheduleTone(ctx, midiToFrequency(note.midi - TENOR_SAX_TRANSPOSITION), time, length - 0.07);
      // Die Hervorhebung läuft über normale Timer; das Audio selbst ist exakt geplant.
      const startMs = (time - ctx.currentTime) * 1000;
      this.#timeouts.push(setTimeout(() => (this.currentIndex = i), startMs));
      time += length;
    });

    const endMs = (time - ctx.currentTime) * 1000;
    this.#timeouts.push(setTimeout(() => this.#finish(), endMs));
  }

  stop() {
    this.#timeouts.forEach(clearTimeout);
    this.#timeouts = [];
    for (const osc of this.#oscillators) {
      try {
        osc.stop();
      } catch {
        // Schon beendet – egal.
      }
    }
    this.#finish();
  }

  #finish() {
    this.#oscillators = [];
    this.isPlaying = false;
    this.currentIndex = null;
  }

  /** Ein Ton: Oszillator → Tiefpass → Lautstärke-Hüllkurve → Lautsprecher. */
  #scheduleTone(ctx: AudioContext, frequency: number, time: number, duration: number) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = frequency;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(VOLUME, time + 0.05); // weicher Einsatz
    gain.gain.setValueAtTime(VOLUME, time + duration - 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration); // kurzes Absetzen

    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + duration + 0.02);
    this.#oscillators.push(osc);
  }
}
