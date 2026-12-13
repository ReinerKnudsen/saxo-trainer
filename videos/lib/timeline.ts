// Zeitleiste einer Aufnahme: Wann wurde welcher Ton „gespielt“, wann welcher Satz gesprochen?
//
// Warum? Playwright nimmt nur Bild auf, keinen Ton. Deshalb merken wir uns während der
// Aufnahme jede Ton- und Sprach-Aktion mit Zeitstempel und bauen die Tonspur hinterher
// selbst (siehe soundtrack.ts). Weil das Skript die Töne ja selbst auslöst, wissen wir
// auf die Millisekunde, wann im Video was klingen muss.

export type ToneEvent = { atMs: number; frequency: number | null };
export type SpeechEvent = { atMs: number; file: string; durationMs: number };

let startedAt: number | null = null;
export const tones: ToneEvent[] = [];
export const speech: SpeechEvent[] = [];

/** Direkt nach dem Start der Bildaufnahme aufrufen: Ab hier zählt die Zeit (0 ms = Videoanfang). */
export function startTimeline() {
  startedAt = performance.now();
  tones.length = 0;
  speech.length = 0;
}

/** Millisekunden seit Videoanfang. Vor dem Start: null (Aktion kommt nicht in die Tonspur). */
export function nowMs(): number | null {
  return startedAt === null ? null : performance.now() - startedAt;
}

/** frequency = null heißt Stille. */
export function logTone(frequency: number | null) {
  const atMs = nowMs();
  if (atMs !== null) tones.push({ atMs, frequency });
}

export function logSpeech(file: string, durationMs: number) {
  const atMs = nowMs();
  if (atMs !== null) speech.push({ atMs, file, durationMs });
}
