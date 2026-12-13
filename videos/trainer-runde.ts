// Bedienungsvideo: eine Runde im Notentrainer (Startseite).
//
// Zeigt: Runde starten → Treffer → falscher Ton (rot) → Treffer → falsche Oktave
// (Fehler) → Treffer → Beenden. Mit Sprecherstimme und hörbaren Tönen.
//
// Aufruf (Dev-Server muss laufen):  npm run video:trainer
// Ergebnis:                         videos/out/trainer-runde.mp4
//
// Achtung Timing: Jede Note hat 5 Sekunden (TIME_LIMIT_MS), und die Uhr läuft auch,
// während gesprochen wird. Regel: pro Note höchstens EIN Satz, und er beginnt, wenn die
// Note erscheint. Ein zweiter Satz mitten in der Note müsste auf den ersten warten, und
// dann läuft die Zeit ab (so passiert mit der Stimme „Daniel“, die länger spricht als „Anna“).
// Das Skript prüft am Ende den Spielstand (4 richtig, 1 falsch) und bricht sonst ab,
// damit kein kaputtes Video entsteht.

import type { Page } from 'playwright';
import { naturalNotesBetween, type WrittenNote } from '../src/lib/music/notes.ts';
import { playWrittenNote, silence } from './lib/fake-microphone.ts';
import { caption, clearCaption, pause, recordVideo, speechDone } from './lib/recorder.ts';

/** Was gesagt und gleichzeitig als Untertitel gezeigt wird. Ungefähre Sprechdauer mit ElevenLabs „Daniel“. */
const SAY = {
  intro: 'Im Notentrainer erscheint eine Note. Du spielst sie auf dem Tenorsax.', // ≈ 4,9 s
  start: 'Tippe auf „Runde starten“. Das Mikrofon geht an.', // ≈ 3,8 s
  hold: 'Spiele die Note und halte sie kurz, bis sie grün wird.', // ≈ 3,8 s
  timer: 'Der blaue Balken zeigt die Zeit: fünf Sekunden pro Note.', // ≈ 4,3 s
  wrong: 'Ein falscher Ton erscheint rot daneben.', // ≈ 3,0 s
  octave: 'Die Oktave muss stimmen. Eine Oktave daneben zählt als Fehler.', // ≈ 4,5 s
  retry: 'Verfehlte Noten kommen nach drei anderen wieder.', // ≈ 3,4 s
  end: 'Mit „Beenden“ hörst du auf. Deine Ergebnisse landen in der Statistik.' // ≈ 5,3 s
};

// Alle Stammtöne, die im Notensystem vorkommen können, zum Nachschlagen per Name („C4“).
const NOTES = naturalNotesBetween(48, 96);

/**
 * Wartet, bis eine andere Note als `previous` im Notensystem steht, und liefert sie.
 * Die App schreibt die Zielnote ins aria-label des Notensystems („Note C4“).
 * Der Trainer bringt nie zweimal dieselbe Note hintereinander, deshalb reicht „anders als vorher“.
 */
async function nextNote(page: Page, previous: WrittenNote | null): Promise<WrittenNote> {
  const staff = page.locator('svg[role="img"]').first();
  const label = await staff.evaluate(
    (svg, prev) =>
      new Promise<string>((resolve) => {
        const check = () => {
          const value = svg.getAttribute('aria-label') ?? '';
          if (value.startsWith('Note ') && value !== prev) resolve(value);
          else requestAnimationFrame(check);
        };
        check();
      }),
    previous ? `Note ${previous.name}${previous.octave}` : null
  );
  const note = NOTES.find((n) => `Note ${n.name}${n.octave}` === label);
  if (!note) throw new Error(`Unbekannte Note im Notensystem: ${label}`);
  return note;
}

/**
 * Spielt die Note, bis die App „✓“ zeigt, dann Stille.
 * Kommt der Treffer nicht vor Ablauf der 5 Sekunden, bricht das Skript ab: Dann stimmt das
 * Timing nicht, und weiterzuspielen würde den ganzen Ablauf durcheinanderbringen.
 */
async function playUntilHit(page: Page, note: WrittenNote) {
  await playWrittenNote(page, note.midi);
  const hit = page.locator('.answer .ok').waitFor({ timeout: 6000 }).then(() => true);
  const miss = page.locator('.answer .bad').waitFor({ timeout: 6000 }).then(() => false);
  const result = await Promise.race([hit, miss]).catch(() => false);
  await silence(page);
  if (!result) throw new Error(`Timing: ${note.name}${note.octave} wurde nicht rechtzeitig getroffen. Sätze kürzen oder Pausen anpassen.`);
}

/** Prüft den Spielstand unten (Richtig / Falsch). */
async function expectScore(page: Page, hits: number, misses: number) {
  const [h, m] = await page.locator('.stats strong').allTextContents();
  if (Number(h) !== hits || Number(m) !== misses) {
    throw new Error(`Spielstand ${h} richtig / ${m} falsch, erwartet ${hits} / ${misses}. Video verworfen.`);
  }
}

/** Nächster Stammton darüber (für den absichtlich falschen Ton). */
function neighbour(note: WrittenNote): WrittenNote {
  const index = NOTES.findIndex((n) => n.midi === note.midi);
  return NOTES[index + 1];
}

await recordVideo({
  name: 'trainer-runde',
  path: '/',
  seed: 7,
  narration: Object.values(SAY),
  scenario: async (page) => {
    await caption(page, SAY.intro);
    await page.screencast.showChapter('Notentrainer', { duration: 4600 });
    await speechDone();

    await caption(page, SAY.start);
    await speechDone();
    await page.getByRole('button', { name: 'Runde starten' }).click();

    // Die Zeiten in Klammern: ab Erscheinen der Note, mit „Daniel“ gemessen.

    // 1. Treffer mit etwas Bedenkzeit (Treffer ≈ 2,1 s)
    let note = await nextNote(page, null);
    await caption(page, SAY.hold);
    await pause(1800);
    await playUntilHit(page, note);

    // 2. Treffer erst spät, damit man den Zeitbalken laufen sieht (Satz beginnt ≈ 0,5 s,
    //    Treffer ≈ 3,3 s)
    note = await nextNote(page, note);
    await caption(page, SAY.timer);
    await pause(2600);
    await playUntilHit(page, note);

    // 3. Erst daneben, dann richtig. Der Satz zum Zeitbalken spricht noch kurz in diese Note
    //    hinein, deshalb nur EIN Satz hier (Satz beginnt ≈ 0,3 s, Treffer ≈ 2,8 s).
    note = await nextNote(page, note);
    await caption(page, SAY.wrong);
    await pause(400);
    await playWrittenNote(page, neighbour(note).midi);
    await pause(1800);
    await playUntilHit(page, note);

    // 4. Richtiger Ton in der falschen Oktave, bis die Zeit abläuft
    note = await nextNote(page, note);
    await caption(page, SAY.octave);
    await pause(600);
    await playWrittenNote(page, note.midi >= 72 ? note.midi - 12 : note.midi + 12);
    await page.locator('.answer .bad').waitFor({ timeout: 7000 });
    await silence(page);
    await caption(page, SAY.retry);

    // 5. Noch ein Treffer, erst wenn der Satz zu Ende ist (≈ 2,2 s in diese Note hinein)
    note = await nextNote(page, note);
    await speechDone();
    await pause(400);
    await playUntilHit(page, note);

    // Beenden antippen, während der Satz noch läuft: Die nächste Note erscheint 1,2 s nach
    // dem Treffer, und der Schlusssatz ist zu lang, um vorher fertig zu werden.
    await caption(page, SAY.end);
    await pause(900);
    await page.getByRole('button', { name: 'Beenden' }).click();
    await expectScore(page, 4, 1);
    await speechDone();
    await pause(1200);
    await clearCaption();
  }
});
