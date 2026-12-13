// Gemeinsamer Rahmen für alle Bedienungsvideos: Browser starten, Seite öffnen,
// aufnehmen, Tonspur bauen, als MP4 speichern. Ein Video-Skript liefert nur noch den
// Ablauf (`scenario`) und die gesprochenen Sätze (`narration`).
//
// Voraussetzung: Der Dev-Server läuft (`npm run dev`). Andere Adresse über BASE_URL.

import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright';
import { installFakeMicrophone } from './fake-microphone.ts';
import { collectAppTones, installAppAudioLog, pageNow } from './app-audio.ts';
import { muxVideo, renderSpeech, renderTones, segmentsFromEvents, speechSource, type SpeechClip, type ToneSegment } from './soundtrack.ts';
import { logSpeech, nowMs, speech, startTimeline, tones } from './timeline.ts';

const BASE_URL = process.env.BASE_URL ?? 'https://localhost:5173';
const OUT_DIR = new URL('../out/', import.meta.url).pathname;
/** Zwischenspeicher für Sprachdateien: Unveränderte Sätze werden nicht neu erzeugt. */
const SPEECH_CACHE = join(OUT_DIR, '.speech');

/** Handy-Format, weil die App fürs Handy am Notenständer gedacht ist (iPhone 14/15). */
const VIEWPORT = { width: 390, height: 844 };
/**
 * Videogröße = Viewport. Ausprobiert: Playwright nimmt in CSS-Pixeln auf, auch bei
 * deviceScaleFactor 2. Eine doppelte Videogröße ergab nur ein Bild im linken oberen
 * Viertel und grauen Rand. Für ein größeres Video hinterher mit ffmpeg hochskalieren.
 */
const VIDEO_SIZE = VIEWPORT;

type RecordOptions = {
  /** Dateiname ohne Endung, z. B. "trainer-runde". */
  name: string;
  /** Pfad der Seite, z. B. "/" oder "/stuecke/entchen". */
  path: string;
  /** Startwert für den Zufall: gleicher Wert → gleiche Noten → gleiches Video. */
  seed?: number;
  /**
   * Sätze, die gesprochen werden sollen (jeweils genau der Text eines `caption`-Aufrufs).
   * Sie werden VOR der Aufnahme mit `say` erzeugt und gespeichert. Während der Aufnahme dauert
   * `say` sonst bis zu einer Sekunde, und in der Zeit läuft im Trainer schon die 5-Sekunden-Uhr.
   * Weglassen = Video ohne Sprecher; die Untertitel erscheinen trotzdem.
   */
  narration?: string[];
  scenario: (page: Page) => Promise<void>;
};

const clips = new Map<string, SpeechClip>();

export async function recordVideo({ name, path, seed = 1, narration = [], scenario }: RecordOptions) {
  mkdirSync(OUT_DIR, { recursive: true });
  const webm = join(OUT_DIR, `${name}.webm`);
  const wav = join(OUT_DIR, `${name}.wav`);
  const mp4 = join(OUT_DIR, `${name}.mp4`);

  clips.clear();
  if (narration.length) console.log(`Sprecher: ${speechSource()}`);
  for (const text of narration) clips.set(text, await renderSpeech(text, SPEECH_CACHE));

  // Autoplay erlauben: Sonst startet der AudioContext im Browser nicht zuverlässig.
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  let totalMs = 0;
  let appTones: ToneSegment[] = [];
  try {
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      // Der Dev-Server nutzt ein selbst signiertes Zertifikat (plugin-basic-ssl).
      ignoreHTTPSErrors: true,
      locale: 'de-DE'
    });
    // Frischer Context = leere IndexedDB: Die Aufnahme berührt deine echte Statistik nicht.
    await context.addInitScript(installFakeMicrophone, seed);
    // Töne, die die App selbst spielt (Vorspielen), für die Tonspur mitschreiben.
    await context.addInitScript(installAppAudioLog);

    const page = await context.newPage();
    await page.goto(new URL(path, BASE_URL).href);
    await page.waitForLoadState('networkidle');

    // Aufnahme erst nach dem Laden starten: So beginnt das Video nicht mit einer weißen Seite.
    await page.screencast.start({ path: webm, size: VIDEO_SIZE });
    startTimeline(); // 0 ms der Tonspur = Anfang des Videos
    const videoStartPageMs = await pageNow(page);
    // Bei jedem Tippen erscheint ein heller Kreis, wie ein Finger auf dem Handy. Ohne Mauszeiger
    // (gibt es am Handy nicht) und ohne Titel: Der zeigte sonst Playwright-Code wie
    // „getByRole('button', …)“ oben im Bild.
    await page.screencast.showActions({
      cursor: 'none',
      duration: 700,
      style: {
        point: 'width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.35);border:2px solid rgba(255,255,255,.7)',
        title: 'display:none'
      }
    });
    await scenario(page);
    await speechDone(); // letzten Satz nicht abschneiden
    totalMs = nowMs() ?? 0;
    appTones = await collectAppTones(page, videoStartPageMs, totalMs);
    await page.screencast.stop();
    await context.close();
  } finally {
    await browser.close();
  }

  renderTones([...segmentsFromEvents(tones, totalMs), ...appTones], totalMs, wav);
  muxVideo(webm, wav, speech, mp4);
  rmSync(webm);
  rmSync(wav);
  console.log(`Video gespeichert: ${mp4}`);
}

/** Zeitpunkt (ms seit Videoanfang), an dem der aktuelle Satz zu Ende gesprochen ist. */
let speechEndsAt = 0;

/** Wartet, bis der Sprecher fertig ist. Zum Beispiel bevor geklickt wird, was gerade erklärt wurde. */
export async function speechDone() {
  const remaining = speechEndsAt - (nowMs() ?? 0);
  if (remaining > 0) await pause(remaining);
}

/**
 * Untertitel unten im Bild. Steht der Text in `narration`, wird er gleichzeitig gesprochen.
 * Kehrt sofort zurück, der Ablauf läuft also weiter, während gesprochen wird. Spricht noch
 * der vorige Satz, wartet `caption` erst, damit sich zwei Sätze nie überlagern.
 */
let currentCaption: { dispose(): Promise<void> } | null = null;
export async function caption(page: Page, text: string) {
  const clip = clips.get(text);
  await speechDone();
  await currentCaption?.dispose();
  currentCaption = await page.screencast.showOverlay(
    `<div style="position:fixed;left:16px;right:16px;bottom:28px;padding:12px 16px;border-radius:14px;
      background:rgba(8,21,34,.9);color:#eef3fb;font:600 16px/1.4 -apple-system,BlinkMacSystemFont,sans-serif;
      text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.4)">${text}</div>`
  );
  if (!clip) return; // stummer Untertitel
  logSpeech(clip.file, clip.durationMs);
  speechEndsAt = (nowMs() ?? 0) + clip.durationMs;
}

export async function clearCaption() {
  await currentCaption?.dispose();
  currentCaption = null;
}

/** Pause, damit Zuschauer mitlesen können. */
export const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
