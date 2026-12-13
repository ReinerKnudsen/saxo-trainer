// Bedienungsvideo: eine Melodie anhören und selbst spielen (Melodie-Seite).
//
// Zeigt: Melodie wählen → Tempo einstellen → Vorspielen → selbst spielen, mit einem
// absichtlich falschen Ton → Ergebnis. Ohne Sprecher, mit Untertiteln und hörbaren Tönen
// (Vorspielen und gespielte Töne).
//
// Aufruf (Dev-Server muss laufen):  npm run video:melodie
// Ergebnis:                         videos/out/melodie-spielen.mp4

import type { Page } from 'playwright';
import { naturalNotesBetween, type WrittenNote } from '../src/lib/music/notes.ts';
import { playWrittenNote, silence } from './lib/fake-microphone.ts';
import { caption, clearCaption, pause, recordVideo } from './lib/recorder.ts';

const PIECE_TITLE = 'Alle meine Entchen';
const TEMPO_BPM = 120;
/** Diese Note (Zählung ab 0) wird absichtlich falsch gespielt: einen Stammton zu hoch. */
const WRONG_NOTE_INDEX = 7;
/**
 * Pause vor einer Wiederholung desselben Tons. Die App wertet denselben Ton erst wieder,
 * wenn kurz Stille war (wie das Absetzen mit der Zunge). Das Analysefenster des Detektors
 * ist ca. 170 ms lang, mit 300 ms ist sicher eine stille Messung dabei.
 */
const REPEAT_GAP_MS = 300;

const NOTES = naturalNotesBetween(48, 96);
const BEATS: Record<string, number> = { Viertel: 1, Halbe: 2, 'punktierte Halbe': 3, Ganze: 4 };

type MelodyNote = { note: WrittenNote; beats: number };

/**
 * Liest die Melodie aus dem Notenbild. Jede Zeile hat ein aria-label wie
 * „Notenzeile: C4 Viertel, D4 Viertel, G4 Halbe“ (siehe PieceStaff.svelte).
 */
async function readMelody(page: Page): Promise<MelodyNote[]> {
  const labels = await page.locator('svg[aria-label^="Notenzeile:"]').evaluateAll((svgs) =>
    svgs.map((svg) => svg.getAttribute('aria-label') ?? '')
  );
  return labels.flatMap((label) =>
    label
      .replace('Notenzeile: ', '')
      .split(', ')
      .map((entry) => {
        const [name, ...value] = entry.split(' ');
        const note = NOTES.find((n) => `${n.name}${n.octave}` === name);
        const beats = BEATS[value.join(' ')];
        if (!note || !beats) throw new Error(`Unbekannte Note im Notenbild: ${entry}`);
        return { note, beats };
      })
  );
}

/** Wartet, bis die App die Note `index` gewertet hat (Anzeige springt weiter oder Ergebnis erscheint). */
async function waitUntilCounted(page: Page, index: number, total: number) {
  const nextText = index + 1 < total ? `Note ${index + 2} von ${total}` : 'richtig';
  await page.locator('.status').filter({ hasText: nextText }).waitFor();
}

/** Spielt die Melodie im Rhythmus mit, Note für Note. */
async function playAlong(page: Page, melody: MelodyNote[]) {
  const beatMs = 60000 / TEMPO_BPM;
  for (const [i, { note, beats }] of melody.entries()) {
    const played = i === WRONG_NOTE_INDEX ? NOTES[NOTES.indexOf(note) + 1] : note;
    const startedAt = Date.now();
    await playWrittenNote(page, played.midi);
    // Erkennen dauert ca. 0,4 s. Erst danach geht es weiter, sonst überholt das Skript die App.
    await waitUntilCounted(page, i, melody.length);

    const next = melody[i + 1];
    const repeat = next && next.note.midi === played.midi && i + 1 !== WRONG_NOTE_INDEX;
    const rest = beats * beatMs - (Date.now() - startedAt) - (repeat ? REPEAT_GAP_MS : 0);
    if (rest > 0) await pause(rest);
    if (repeat) {
      await silence(page);
      await pause(REPEAT_GAP_MS);
    }
  }
  await silence(page);
}

/** Notenbild ganz zeigen (die Buttons liegen darunter, außerhalb des Bildschirms). */
async function scrollToNotes(page: Page) {
  await page.locator('.card').evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  await pause(700);
}

await recordVideo({
  name: 'melodie-spielen',
  path: '/stuecke',
  scenario: async (page) => {
    await page.screencast.showChapter('Melodien', {
      description: 'Erst anhören, dann selbst spielen.',
      duration: 2500
    });
    await pause(2700);

    await caption(page, 'Wähle eine Melodie aus der Liste.');
    await pause(1800);
    await page.getByRole('link', { name: new RegExp(PIECE_TITLE) }).click();
    await page.waitForURL('**/stuecke/*');
    const melody = await readMelody(page);
    await pause(1500);

    await caption(page, 'Mit dem Regler stellst du das Vorspiel-Tempo ein.');
    const slider = page.getByRole('slider');
    await slider.scrollIntoViewIfNeeded();
    await pause(1200);
    await slider.fill(String(TEMPO_BPM));
    await pause(1500);

    await caption(page, '„Vorspielen“ spielt dir die Melodie vor.');
    await pause(1500);
    await page.getByRole('button', { name: 'Vorspielen' }).click();
    await scrollToNotes(page);
    await clearCaption();
    // Fertig, wenn die App wieder „Erst anhören …“ zeigt.
    await page.locator('.status').filter({ hasText: 'Erst anhören' }).waitFor({ timeout: 60000 });
    await pause(800);

    await caption(page, 'Jetzt du: Tippe auf „Selbst spielen“.');
    await pause(1500);
    await page.getByRole('button', { name: 'Selbst spielen' }).click();
    await scrollToNotes(page);
    await caption(page, 'Jeder Ton zählt sofort. Richtig wird grün, falsch rot.');
    await playAlong(page, melody);

    await pause(600);
    await caption(page, 'Am Ende siehst du, welche Noten daneben waren.');
    await pause(4000);
    await clearCaption();
    await pause(500);
  }
});
