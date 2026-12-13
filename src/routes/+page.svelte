<!--
  v0.2 – Notentrainer: Eine Note erscheint, du spielst sie.
  Die Seite verbindet nur die Bausteine:
    PitchDetector (Mikrofon)  →  TrainingSession (Regeln)  →  Staff + Anzeige (Oberfläche)
  Die eigentliche Logik steht in $lib/trainer/session.svelte.ts.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { PitchDetector } from '$lib/audio/pitch-detector.svelte';
  import { TrainingSession, TIME_LIMIT_MS } from '$lib/trainer/session.svelte';
  import Staff from '$lib/components/Staff.svelte';
  import { writtenNoteFromMidi } from '$lib/music/notes';
  import { saveAttempt } from '$lib/trainer/results-store';

  const detector = new PitchDetector();
  const session = new TrainingSession();

  // Jede Messung des Mikrofons geht direkt an die Trainingslogik.
  detector.onReading = (reading, time) => session.handleReading(reading, time);

  // Jedes Ergebnis landet dauerhaft im Browser – Grundlage für die Statistik-Seite.
  session.onResult = (result) => {
    saveAttempt({
      midi: result.target.midi,
      hit: result.hit,
      reactionMs: result.reactionMs,
      playedAt: Date.now()
    }).catch((error) => console.error('Ergebnis konnte nicht gespeichert werden', error));
  };

  onMount(() => () => {
    session.stop();
    void detector.stop();
  });

  // Mikrofon starten muss aus einem Tap heraus passieren (iOS-Vorgabe), deshalb
  // startet derselbe Button Mikrofon und Runde gemeinsam.
  async function begin() {
    await detector.start();
    if (detector.isRunning) session.start();
  }

  async function end() {
    session.stop();
    await detector.stop();
  }

  // Option "Falsche Note anzeigen". Die Wahl merkt sich der Browser (localStorage),
  // damit sie beim nächsten Öffnen noch stimmt. Geht ohne Prüfung, weil ssr = false.
  const SHOW_WRONG_KEY = 'showWrongNote';
  /** Schonfrist nach einer neuen Note: Der Nachklang der vorherigen Note soll nicht rot aufblinken. */
  const WRONG_NOTE_DELAY_MS = 1000;
  let showWrongNote = $state(localStorage.getItem(SHOW_WRONG_KEY) !== 'false');
  $effect(() => localStorage.setItem(SHOW_WRONG_KEY, String(showWrongNote)));

  /**
   * Die Note, die gerade klingt – aber nur, wenn sie falsch ist.
   * Beispiel: Ziel ist G4 (MIDI 67), du spielst A4 (69) → A4 erscheint rot links.
   * Spielst du G4 oder gar nichts, ist das Ergebnis null und links bleibt alles leer.
   * In der ersten Sekunde nach einer neuen Note zeigen wir nie etwas an (Schonfrist).
   */
  const wrongNote = $derived.by(() => {
    const heard = detector.reading;
    if (!showWrongNote || session.phase !== 'playing' || !session.target || !heard) return null;
    if (session.elapsedMs < WRONG_NOTE_DELAY_MS) return null;
    if (heard.writtenMidi === session.target.midi) return null;
    return writtenNoteFromMidi(heard.writtenMidi);
  });

  const total = $derived(session.hits + session.misses);
  const feedback = $derived(session.phase === 'hit' ? 'hit' : session.phase === 'miss' ? 'miss' : 'neutral');

  /** Erklärt einen Fehler: falsche Oktave, falscher Ton oder gar nichts gehört. */
  const missExplanation = $derived.by(() => {
    const result = session.lastResult;
    if (!result || result.hit) return '';
    const heard = result.lastHeard;
    if (!heard) return 'Kein Ton erkannt.';
    if (heard.name === result.target.name) return `Richtiger Ton, aber falsche Oktave (${heard.name}${heard.octave}).`;
    return `Gehört: ${heard.name}${heard.octave}`;
  });
</script>

<svelte:head>
  <title>Saxophone Trainer</title>
</svelte:head>

<main>
  <header>
    <div class="eyebrow">VERSION 0.2 · STAMMTÖNE</div>
    <h1>Spiele die Note</h1>
  </header>

  <section class="card">
    <Staff note={session.target} {feedback} {wrongNote} />

    <div class="answer" aria-live="polite">
      {#if session.phase === 'hit' && session.lastResult}
        <span class="ok">✓ {session.lastResult.target.name}</span>
        <small>{(session.lastResult.reactionMs! / 1000).toFixed(1)} s</small>
      {:else if session.phase === 'miss' && session.lastResult}
        <!-- Bei Fehler den Namen zeigen – so lernt man die Note fürs nächste Mal. -->
        <span class="bad">{session.lastResult.target.name}{session.lastResult.target.octave}</span>
        <small>{missExplanation}</small>
      {:else if session.phase === 'playing'}
        <span class="muted">?</span>
        <small>Live: {detector.reading ? detector.reading.name : '—'}</small>
      {:else}
        <span class="muted">—</span>
      {/if}
    </div>

    <div class="countdown" aria-hidden="true">
      <div class="countdown-fill" style={`width:${(session.remainingMs / TIME_LIMIT_MS) * 100}%`}></div>
    </div>
  </section>

  <section class="stats">
    <div><strong>{session.hits}</strong><span>Richtig</span></div>
    <div><strong>{session.misses}</strong><span>Falsch</span></div>
    <div><strong>{total ? Math.round((session.hits / total) * 100) : 0} %</strong><span>Quote</span></div>
  </section>

  {#if session.phase === 'idle'}
    <button class="start" onclick={begin} disabled={detector.isStarting}>
      {detector.isStarting ? 'Starte Mikrofon …' : 'Runde starten'}
    </button>
  {:else}
    <button class="stop" onclick={end}>Beenden</button>
  {/if}

  <label class="option">
    <input type="checkbox" class="checkbox" bind:checked={showWrongNote} />
    Falsch gespielte Note rot anzeigen
  </label>

  {#if detector.errorMessage}
    <p class="error" role="alert">{detector.errorMessage}</p>
  {/if}

  <p class="hint">
    Notierte Töne für B-Tenorsax, tiefes C bis C6, nur Stammtöne. Halte den Ton kurz, bis er grün wird.
    Verfehlte Noten kommen nach drei anderen wieder.
  </p>
</main>

<style>
  header { margin-bottom: 16px; }
  .eyebrow { color: #8fa4c4; font-size: 11px; font-weight: 700; letter-spacing: .16em; }
  h1 { margin: 8px 0 0; font-size: clamp(28px, 7vw, 38px); letter-spacing: -.03em; }
  .card { background: linear-gradient(145deg, #1d2b42, #172338); border: 1px solid #34445e; border-radius: 24px; padding: 16px 16px 18px; }
  .answer { display: flex; flex-direction: column; align-items: center; min-height: 74px; margin-top: 4px; }
  .answer span { font-size: 40px; font-weight: 750; line-height: 1.1; }
  .answer small { color: #a9bad1; font-size: 14px; margin-top: 4px; }
  .ok { color: #46d49a; }
  .bad { color: #f08a78; }
  .muted { color: #5d6f89; }
  .countdown { height: 6px; background: #0e1725; border-radius: 6px; overflow: hidden; margin-top: 12px; }
  .countdown-fill { height: 100%; background: #8fb6f4; }
  .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 16px 0; }
  .stats div { background: #182438; border: 1px solid #2c3b53; border-radius: 14px; padding: 12px; text-align: center; }
  .stats strong { display: block; font-size: 24px; font-variant-numeric: tabular-nums; }
  .stats span { color: #9eafc8; font-size: 12px; }
  button { appearance: none; width: 100%; border: 0; border-radius: 13px; padding: 16px 18px; color: #081522; font-size: 16px; font-weight: 700; cursor: pointer; }
  .start { background: #77e0b3; }
  .stop { background: #f0b6aa; }
  button:disabled { opacity: .65; }
  .option { display: flex; align-items: center; gap: 10px; margin-top: 14px; color: #c3d0e2; font-size: 14px; cursor: pointer; }
  .error { color: #ffb6a9; font-size: 13px; }
  .hint { color: #8fa2bc; font-size: 12px; line-height: 1.6; margin-top: 16px; }
</style>
