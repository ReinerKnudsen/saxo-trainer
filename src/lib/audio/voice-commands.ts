// Sprachbefehle für die Melodie-Seite: aus dem erkannten Text wird ein Befehl.
// Bewusst eine reine Funktion (ohne Browser-API), damit sie sich einfach testen lässt.
// Die Spracherkennung selbst steht in voice-control.svelte.ts.

export type VoiceCommand = 'stop' | 'restart';

/** Wörter, die die laufende Runde beenden. */
const STOP_WORDS = ['stopp', 'stop'];
/** Wortfolgen, die die Runde neu beginnen (Wörter durch Leerzeichen getrennt). */
const RESTART_PHRASES = ['nochmal', 'noch mal', 'noch einmal'];

/** Kleinschreibung, Satzzeichen weg, Leerzeichen vereinheitlicht. */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Befehl im erkannten Text suchen. „Stopp“ gewinnt, wenn beides vorkommt. */
export function parseVoiceCommand(transcript: string): VoiceCommand | null {
  const text = ` ${normalize(transcript)} `;
  if (STOP_WORDS.some((w) => text.includes(` ${w} `))) return 'stop';
  if (RESTART_PHRASES.some((p) => text.includes(` ${p} `))) return 'restart';
  return null;
}
