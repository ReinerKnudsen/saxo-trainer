// Mikrofon-Ersatz für Bedienungsvideos.
//
// Die App hört übers Mikrofon zu. Im Video gibt es kein Saxophon, also ersetzen wir
// `navigator.mediaDevices.getUserMedia` im Browser durch einen Sinus-Generator
// (Web Audio OscillatorNode). Das Aufnahme-Skript sagt dann von außen, welcher Ton
// gerade „gespielt“ wird. Die App merkt keinen Unterschied: Sie bekommt einen ganz
// normalen MediaStream und analysiert ihn wie ein echtes Mikrofon.
//
// Warum ein Init-Script statt Chromium-Flags mit WAV-Datei? Die Noten im Trainer kommen
// zufällig. Eine fertige Audiodatei könnte nicht darauf reagieren, der Oszillator schon.

import type { Page } from 'playwright';
import { midiToFrequency, TENOR_SAX_TRANSPOSITION } from '../../src/lib/music/notes.ts';
import { logTone } from './timeline.ts';

/**
 * Läuft im Browser vor jedem Seitenskript (über `context.addInitScript`).
 * Darf deshalb nichts von außen verwenden: Playwright schickt nur den Funktionstext.
 *
 * `seed` macht Math.random vorhersagbar. So kommen bei jeder Aufnahme dieselben Noten,
 * und das Video sieht beim nächsten Durchlauf genauso aus.
 */
export function installFakeMicrophone(seed: number) {
  // mulberry32: kleiner Zufallsgenerator mit Startwert. Gleicher Startwert → gleiche Folge.
  let state = seed >>> 0;
  Math.random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  let oscillator: OscillatorNode | null = null;
  let gain: GainNode | null = null;
  let context: AudioContext | null = null;

  // Erst beim ersten getUserMedia-Aufruf bauen: Der kommt aus dem Klick auf „Runde starten“,
  // und ein AudioContext läuft im Browser erst nach einer Nutzeraktion.
  async function createStream(): Promise<MediaStream> {
    context = new AudioContext();
    if (context.state === 'suspended') await context.resume();
    oscillator = context.createOscillator();
    // Nicht in den Mitschnitt der App-Töne aufnehmen (app-audio.ts). Unsere Töne kennt die
    // Zeitleiste schon, sonst kämen sie doppelt in die Tonspur.
    (oscillator as unknown as { skipAudioLog: boolean }).skipAudioLog = true;
    oscillator.type = 'sine';
    gain = context.createGain();
    gain.gain.value = 0; // Stille, bis das Skript einen Ton anfordert
    const destination = context.createMediaStreamDestination();
    oscillator.connect(gain).connect(destination);
    oscillator.start();
    return destination.stream;
  }

  navigator.mediaDevices.getUserMedia = () => createStream();

  // Schnittstelle für das Aufnahme-Skript (aufgerufen per page.evaluate).
  (window as unknown as { __fakeMic: unknown }).__fakeMic = {
    play(frequency: number) {
      if (!context || !oscillator || !gain) return;
      oscillator.frequency.setValueAtTime(frequency, context.currentTime);
      // 0.3 ist deutlich über der Stilleschwelle der App (Pegel 2 %).
      gain.gain.setValueAtTime(0.3, context.currentTime);
    },
    silence() {
      if (!context || !gain) return;
      gain.gain.setValueAtTime(0, context.currentTime);
    }
  };
}

type FakeMicWindow = { __fakeMic: { play(frequency: number): void; silence(): void } };

/**
 * „Spielt“ eine notierte Note auf dem Tenorsax.
 * Beispiel: notiert C4 (MIDI 60) klingt beim Tenorsax als B♭2 (MIDI 46, ≈ 116,5 Hz).
 * Wir senden die klingende Frequenz, die App rechnet sie zurück in die notierte Note.
 */
export async function playWrittenNote(page: Page, writtenMidi: number) {
  const frequency = midiToFrequency(writtenMidi - TENOR_SAX_TRANSPOSITION);
  await page.evaluate((f) => (window as unknown as FakeMicWindow).__fakeMic.play(f), frequency);
  // Für die Tonspur merken: Der Ton im Browser ist nicht hörbar und wird nicht mit aufgenommen.
  logTone(frequency);
}

export async function silence(page: Page) {
  await page.evaluate(() => (window as unknown as FakeMicWindow).__fakeMic.silence());
  logTone(null);
}
