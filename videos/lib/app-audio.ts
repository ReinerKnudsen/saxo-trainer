// Mitschnitt der Töne, die die App selbst abspielt (z. B. „▶ Vorspielen“ auf der Melodie-Seite).
//
// Playwright nimmt keinen Ton auf. Wir hängen uns deshalb in den Browser und protokollieren
// jeden Oszillator, den die App startet: Frequenz, Start und Ende. Daraus baut
// soundtrack.ts denselben Ton nach. Vorteil: Das funktioniert für jede Seite, die über
// Web Audio Töne spielt, ohne dass die Video-Skripte die Melodie kennen müssen.

import type { Page } from 'playwright';
import type { ToneSegment } from './soundtrack.ts';

type LoggedTone = { frequency: number; startMs: number; endMs: number | null };

/**
 * Läuft im Browser vor jedem Seitenskript (über `context.addInitScript`).
 * Ersetzt OscillatorNode.start/stop durch Versionen, die erst mitschreiben und dann
 * das Original aufrufen. Die App merkt davon nichts.
 */
export function installAppAudioLog() {
  const log: LoggedTone[] = [];
  const entries = new WeakMap<OscillatorNode, LoggedTone>();
  // Audio-Zeit (Sekunden im AudioContext) → Seiten-Zeit (performance.now in ms).
  const toPageMs = (node: OscillatorNode, when: number) =>
    performance.now() + Math.max(0, when - node.context.currentTime) * 1000;

  const originalStart = OscillatorNode.prototype.start;
  const originalStop = OscillatorNode.prototype.stop;

  OscillatorNode.prototype.start = function (when = 0) {
    // Der Mikrofon-Ersatz (fake-microphone.ts) markiert seinen Oszillator: Der gehört nicht zur App.
    if (!(this as unknown as { skipAudioLog?: boolean }).skipAudioLog) {
      const entry: LoggedTone = { frequency: this.frequency.value, startMs: toPageMs(this, when), endMs: null };
      log.push(entry);
      entries.set(this, entry);
    }
    return originalStart.call(this, when);
  };

  OscillatorNode.prototype.stop = function (when = 0) {
    const entry = entries.get(this);
    if (entry) {
      // Geplantes Ende beim Start, evtl. früheres beim Abbrechen („Vorspielen stoppen“): das frühere zählt.
      const end = toPageMs(this, when);
      entry.endMs = entry.endMs === null ? end : Math.min(entry.endMs, end);
    }
    return originalStop.call(this, when);
  };

  (window as unknown as { __appAudio: LoggedTone[] }).__appAudio = log;
}

/** Aktuelle Seiten-Zeit. Beim Videostart abfragen, um Seiten-Zeit in Video-Zeit umzurechnen. */
export function pageNow(page: Page): Promise<number> {
  return page.evaluate(() => performance.now());
}

/** Alle mitgeschriebenen App-Töne als Abschnitte in Video-Zeit (0 ms = Videoanfang). */
export async function collectAppTones(page: Page, videoStartPageMs: number, totalMs: number): Promise<ToneSegment[]> {
  const log = await page.evaluate(() => (window as unknown as { __appAudio: LoggedTone[] }).__appAudio);
  return log
    .map((t) => ({
      frequency: t.frequency,
      startMs: t.startMs - videoStartPageMs,
      endMs: (t.endMs ?? videoStartPageMs + totalMs) - videoStartPageMs
    }))
    .filter((t) => t.endMs > 0 && t.startMs < totalMs);
}
