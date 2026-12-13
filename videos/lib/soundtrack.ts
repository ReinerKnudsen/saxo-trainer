// Tonspur fürs Video: gespielte Töne + Sprecherstimme.
//
// Playwright nimmt keinen Ton auf. Deshalb bauen wir die Tonspur nach der Aufnahme aus der
// Zeitleiste (timeline.ts):
//   1. Töne:    selbst berechnet (additive Synthese) und als WAV-Datei geschrieben.
//   2. Sprache: macOS-Befehl `say` erzeugt pro Satz eine Audiodatei. Läuft lokal,
//               ohne Cloud-Dienst und ohne API-Schlüssel.
//   3. ffmpeg legt alles an die richtigen Zeitpunkte und mischt es unters Bild.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { SpeechEvent, ToneEvent } from './timeline.ts';

// Schlüssel und Stimme aus .env im Projektordner laden (Vorlage: .env.example).
// Fehlt die Datei, ist das kein Fehler: Dann spricht die macOS-Stimme.
try {
  process.loadEnvFile(new URL('../../.env', import.meta.url).pathname);
} catch {
  // keine .env
}

/**
 * Stimme für `say` (Rückfall ohne ElevenLabs). Liste: `say -v '?' | grep de_DE`.
 * Besser klingen die „Premium“-Stimmen. Laden unter Systemeinstellungen → Bedienungshilfen →
 * Gesprochene Inhalte → Systemstimme → Stimmen verwalten, dann z. B. VOICE="Anna (Premium)".
 */
const VOICE = process.env.VOICE ?? 'Anna';
const SAMPLE_RATE = 48000;

/**
 * ElevenLabs wird benutzt, sobald Schlüssel UND Stimme gesetzt sind.
 * Modell eleven_v4: aktuell und spricht Deutsch. Die Sprechgeschwindigkeit lässt sich dort
 * aber nicht einstellen; wer ELEVENLABS_SPEED braucht, nimmt eleven_multilingual_v2.
 */
const ELEVEN = {
  apiKey: process.env.ELEVENLABS_API_KEY ?? '',
  voiceId: process.env.ELEVENLABS_VOICE_ID ?? '',
  model: process.env.ELEVENLABS_MODEL ?? 'eleven_v4',
  speed: process.env.ELEVENLABS_SPEED ? Number(process.env.ELEVENLABS_SPEED) : null
};
const useElevenLabs = Boolean(ELEVEN.apiKey && ELEVEN.voiceId);

// ---------------------------------------------------------------------------
// Sprache
// ---------------------------------------------------------------------------

export type SpeechClip = { file: string; durationMs: number };

/** Für die Ausgabe beim Start: Wer spricht? (Ohne Schlüssel und ohne volle Voice-ID.) */
export function speechSource(): string {
  return useElevenLabs ? `ElevenLabs (${ELEVEN.model}, Stimme …${ELEVEN.voiceId.slice(-4)})` : `macOS say (${VOICE})`;
}

/**
 * Erzeugt die Sprachdatei für einen Satz (oder nimmt sie aus dem Zwischenspeicher).
 * Dateiname = Hash aus Anbieter, Stimme, Einstellungen und Text: Ändert sich irgendetwas
 * davon, entsteht automatisch eine neue Datei. Unveränderte Sätze kosten bei ElevenLabs
 * also keine Credits mehr.
 */
export async function renderSpeech(text: string, cacheDir: string): Promise<SpeechClip> {
  mkdirSync(cacheDir, { recursive: true });
  const settings = useElevenLabs ? `eleven|${ELEVEN.voiceId}|${ELEVEN.model}|${ELEVEN.speed}` : `say|${VOICE}`;
  const hash = createHash('sha1').update(`${settings}\n${text}`).digest('hex').slice(0, 12);
  const file = join(cacheDir, `${hash}.${useElevenLabs ? 'mp3' : 'aiff'}`);
  if (!existsSync(file)) {
    if (useElevenLabs) writeFileSync(file, await elevenLabsSpeech(text));
    else execFileSync('say', ['-v', VOICE, '-o', file, text]);
  }
  return { file, durationMs: durationOf(file) };
}

/** Ein Satz über die ElevenLabs-API → MP3-Daten. */
async function elevenLabsSpeech(text: string): Promise<Buffer> {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(ELEVEN.voiceId)}?output_format=mp3_44100_128`;
  const body: Record<string, unknown> = { text, model_id: ELEVEN.model };
  // language_code nur bei eleven_v4: multilingual_v2 kennt den Parameter nicht.
  if (ELEVEN.model.startsWith('eleven_v4')) body.language_code = 'de';
  if (ELEVEN.speed !== null) body.voice_settings = { speed: ELEVEN.speed };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'xi-api-key': ELEVEN.apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!response.ok) {
    // Fehlermeldung von ElevenLabs weitergeben (z. B. Credit-Limit erreicht, falsche Voice-ID).
    throw new Error(`ElevenLabs ${response.status}: ${await response.text()}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

function durationOf(file: string): number {
  const seconds = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
  return Math.round(Number(seconds.toString().trim()) * 1000);
}

// ---------------------------------------------------------------------------
// Töne
// ---------------------------------------------------------------------------

/**
 * Obertöne (1. = Grundton) mit relativer Lautstärke. Ein reiner Sinus klingt wie ein
 * Testsignal. Mit abnehmenden Obertönen klingt es eher nach Blasinstrument.
 * Kein echtes Saxophon, aber man hört deutlich, welcher Ton gespielt wird.
 */
const HARMONICS = [1, 0.55, 0.4, 0.25, 0.15, 0.08];
const HARMONIC_SUM = HARMONICS.reduce((a, b) => a + b, 0);
const PEAK = 0.3;
/** Ein- und Ausschwingen in ms, damit es nicht knackt. */
const ATTACK_MS = 40;
const RELEASE_MS = 90;
/** Leichtes Vibrato ab 0,3 s, wie beim echten Spielen: 5 Hz, ±0,3 %. */
const VIBRATO_DELAY_MS = 300;
const VIBRATO_HZ = 5;
const VIBRATO_DEPTH = 0.003;

/** Ein klingender Ton von startMs bis endMs (Video-Zeit). */
export type ToneSegment = { frequency: number; startMs: number; endMs: number };

/**
 * Ereignisse des Mikrofon-Ersatzes („Ton an“, „Stille“) → Abschnitte.
 * Ein Ton klingt von seinem Ereignis bis zum nächsten.
 */
export function segmentsFromEvents(events: ToneEvent[], totalMs: number): ToneSegment[] {
  return events.flatMap((event, i) =>
    event.frequency === null ? [] : [{ frequency: event.frequency, startMs: event.atMs, endMs: events[i + 1]?.atMs ?? totalMs }]
  );
}

/** Schreibt alle Töne als Mono-WAV mit genau `totalMs` Länge. */
export function renderTones(segments: ToneSegment[], totalMs: number, wavPath: string) {
  const samples = new Float32Array(Math.ceil((totalMs / 1000) * SAMPLE_RATE));
  for (const s of segments) addTone(samples, s.frequency, Math.max(0, s.startMs), Math.min(totalMs, s.endMs));
  writeFileSync(wavPath, encodeWav(samples));
}

function addTone(samples: Float32Array, frequency: number, startMs: number, endMs: number) {
  const start = Math.floor((startMs / 1000) * SAMPLE_RATE);
  const end = Math.min(samples.length, Math.floor(((endMs + RELEASE_MS) / 1000) * SAMPLE_RATE));
  const holdSamples = ((endMs - startMs) / 1000) * SAMPLE_RATE;
  const attack = (ATTACK_MS / 1000) * SAMPLE_RATE;
  const release = (RELEASE_MS / 1000) * SAMPLE_RATE;
  const vibratoStart = (VIBRATO_DELAY_MS / 1000) * SAMPLE_RATE;
  let phase = 0; // aufsummiert, damit das Vibrato die Tonhöhe ohne Sprünge ändert

  for (let n = start; n < end; n++) {
    const t = n - start;
    const envelope = t < attack ? t / attack : t < holdSamples ? 1 : Math.max(0, 1 - (t - holdSamples) / release);
    const vibrato = t > vibratoStart ? 1 + VIBRATO_DEPTH * Math.sin((2 * Math.PI * VIBRATO_HZ * t) / SAMPLE_RATE) : 1;
    phase += (2 * Math.PI * frequency * vibrato) / SAMPLE_RATE;
    let value = 0;
    HARMONICS.forEach((amp, k) => (value += amp * Math.sin((k + 1) * phase)));
    samples[n] += (value / HARMONIC_SUM) * PEAK * envelope;
  }
}

/** 16-Bit-PCM-WAV: 44 Byte Kopf, danach die Samples. */
function encodeWav(samples: Float32Array): Buffer {
  const buffer = Buffer.alloc(44 + samples.length * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + samples.length * 2, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16); // Größe des fmt-Blocks
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28); // Bytes pro Sekunde
  buffer.writeUInt16LE(2, 32); // Bytes pro Sample
  buffer.writeUInt16LE(16, 34); // Bit pro Sample
  buffer.write('data', 36);
  buffer.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => buffer.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), 44 + i * 2));
  return buffer;
}

// ---------------------------------------------------------------------------
// Zusammenfügen
// ---------------------------------------------------------------------------

/**
 * Lautstärke der Töne. Mit Sprecher etwas leiser, damit man die Erklärung versteht.
 * Ohne Sprecher lauter: Die Töne sind mit PEAK 0.3 berechnet, sonst wäre das Video sehr leise
 * (gemessen: Spitze −14 dB). 2.5 bringt sie auf etwa −3 dB.
 */
const TONE_VOLUME_WITH_SPEECH = 0.6;
const TONE_VOLUME_ALONE = 2.5;

/** Bild (WebM) + Töne (WAV) + Sprachschnipsel an ihren Zeitpunkten → fertiges MP4. */
export function muxVideo(videoPath: string, tonesWav: string, speech: SpeechEvent[], outPath: string) {
  const inputs = ['-i', videoPath, '-i', tonesWav, ...speech.flatMap((s) => ['-i', s.file])];
  // adelay verschiebt jeden Satz an seinen Zeitpunkt. amix mischt alles, normalize=0 verhindert,
  // dass ffmpeg die Lautstärke durch die Anzahl der Spuren teilt.
  const delayed = speech.map((s, i) => `[${i + 2}:a]adelay=${Math.round(s.atMs)}:all=1[s${i}]`);
  const mixInputs = ['[t]', ...speech.map((_, i) => `[s${i}]`)].join('');
  const filter = [
    `[1:a]volume=${speech.length ? TONE_VOLUME_WITH_SPEECH : TONE_VOLUME_ALONE}[t]`,
    ...delayed,
    // alimiter: Wo Stimme und Ton zusammenkommen, wird es sonst lauter als 0 dB und kratzt.
    // level=0, sonst hebt alimiter das Ergebnis gleich wieder auf 0 dB an.
    `${mixInputs}amix=inputs=${speech.length + 1}:normalize=0:duration=first,alimiter=limit=0.89:level=0[a]`
  ].join(';');

  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error', ...inputs,
    '-filter_complex', filter,
    '-map', '0:v', '-map', '[a]',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20',
    '-c:a', 'aac', '-b:a', '160k', '-ar', String(SAMPLE_RATE),
    '-movflags', '+faststart', outPath
  ]);
}
