<!--
  Notenansicht einer Melodie: Vorspielen und selbst spielen. Du bestimmst das Tempo, jeder Ton zählt sofort.
  Welche Melodie, steht in der Adresse (/stuecke/entchen) – siehe +page.ts.
  Bausteine:
    PIECES (Melodien)  →  PieceSession (Regeln: richtig/falsch, weiter)  →  PieceStaff (Notenbild)
    PitchDetector (Mikrofon) liefert die Töne, MelodyPlayer spielt vor.
    VoiceControl (optional) hört während einer Runde auf "Stopp" und "Nochmal".
  Gespeichert wird jeder Durchgang Note für Note (Store `pieceRuns`, siehe results-store.ts), damit die App
  später Problemstellen findet, und welche Melodien schon fehlerfrei gespielt wurden (Häkchen).
  In die Noten-Statistik zählen Melodien nicht.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { PitchDetector } from '$lib/audio/pitch-detector.svelte';
  import { DEFAULT_BPM, MelodyPlayer } from '$lib/audio/melody-player.svelte';
  import { VoiceControl } from '$lib/audio/voice-control.svelte';

  import { savePieceRun } from '$lib/trainer/results-store';
  import { PieceSession } from '$lib/pieces/piece-session.svelte';
  import PieceStaff from '$lib/components/PieceStaff.svelte';
  import { loadPerfectPieces, savePerfectPieces } from '$lib/pieces/perfect-pieces';

  /** Breite der Notenkarte in Pixeln – Svelte misst sie per bind:clientWidth. */
  let cardWidth = $state(0);
  /** iPad quer (breite Karte): vier Takte pro Zeile, sonst zwei. */
  const barsPerLine = $derived(cardWidth > 760 ? 4 : 2);

  const detector = new PitchDetector();
  const session = new PieceSession();
  const player = new MelodyPlayer();
  session.onRunEnd = (run) => void savePieceRun(run).catch(console.error);
  detector.onReading = (reading, time) => session.handleReading(reading, time);

  const voice = new VoiceControl();
  const voiceSupported = VoiceControl.isSupported;
  voice.onCommand = (command) => {
    if (session.phase !== 'listening') return;
    if (command === 'stop') void stopListening();
    else session.start(); // Runde von vorn, Mikrofon bleibt an
  };

  let { data } = $props();
  const piece = $derived(data.piece);
  // Neue Melodie (auch beim Wechsel über die Adresse) → Runde zurücksetzen.
  $effect.pre(() => {
    player.stop();
    session.load(data.piece);
  });

  onMount(() => () => {
    player.stop();
    session.stop();
    void detector.stop();
    voice.stop();
  });

  async function startListening() {
    player.stop(); // nicht gleichzeitig vorspielen und zuhören – das Mikro würde die Lautsprecher hören
    await detector.start();
    if (detector.isRunning) session.start();
  }

  async function stopListening() {
    session.stop();
    await detector.stop();
  }

  async function togglePlayback() {
    if (player.isPlaying) return player.stop();
    await stopListening();
    await player.play(piece.notes, bpm);
  }

  // Melodien, die schon einmal fehlerfrei gespielt wurden → Häkchen in der Liste.
  let perfect = $state(loadPerfectPieces());

  // Wenn die Melodie fertig ist: Mikrofon aus und ggf. Häkchen setzen.
  $effect(() => {
    if (session.phase !== 'done') return;
    void detector.stop();
    if (session.isPerfect && !perfect.has(piece.id)) {
      perfect = new Set([...perfect, piece.id]); // neues Set, damit Svelte die Änderung bemerkt
      savePerfectPieces(perfect);
    }
  });

  // Vorspiel-Tempo in Schlägen pro Minute (Viertel), gemerkt im Browser.
  // Ein neues Tempo gilt beim nächsten Druck auf "Vorspielen".
  const BPM_KEY = 'melodyBpm';
  let bpm = $state(Number(localStorage.getItem(BPM_KEY)) || DEFAULT_BPM);
  $effect(() => localStorage.setItem(BPM_KEY, String(bpm)));

  // Option "Fehler anzeigen", gemerkt im Browser wie beim Trainer.
  const SHOW_MISTAKES_KEY = 'showPieceMistakes';
  let showMistakes = $state(localStorage.getItem(SHOW_MISTAKES_KEY) !== 'false');
  $effect(() => localStorage.setItem(SHOW_MISTAKES_KEY, String(showMistakes)));

  // Option "Sprachsteuerung" (standardmäßig aus): hört nur, solange eine Runde läuft.
  const VOICE_CONTROL_KEY = 'pieceVoiceControl';
  let voiceControl = $state(voiceSupported && localStorage.getItem(VOICE_CONTROL_KEY) === 'true');
  $effect(() => localStorage.setItem(VOICE_CONTROL_KEY, String(voiceControl)));
  $effect(() => {
    if (voiceControl && session.phase === 'listening') voice.start();
    else voice.stop();
  });

  const beatsPerLine = $derived(piece.beatsPerBar * barsPerLine);

  /**
   * Die Melodie in Zeilen à `barsPerLine` Takte zerlegen. Eine Zeile ist ein Bereich von Noten:
   * `offset` = Index der ersten Note, `end` = Index nach der letzten.
   * Beispiel: 4 Viertel + 2 Halbe → erste Zeile hat 6 Noten.
   */
  const lines = $derived.by(() => {
    const result: { offset: number; end: number }[] = [];
    let offset = 0;
    let beats = 0;
    piece.notes.forEach((note, i) => {
      beats += note.beats;
      if (beats >= beatsPerLine || i === piece.notes.length - 1) {
        result.push({ offset, end: i + 1 });
        offset = i + 1;
        beats = 0;
      }
    });
    return result;
  });

  /** Blau hervorgehoben: beim Vorspielen die klingende Note, beim Spielen die nächste. */
  const highlightIndex = $derived(
    player.isPlaying ? player.currentIndex : session.phase === 'listening' ? session.index : null
  );

  const missedNames = $derived(
    piece.notes.filter((_, i) => session.statuses[i] === 'miss').map((n) => `${n.name}${n.octave}`)
  );

</script>

<!-- Tab schließen oder neu laden: Durchgang noch melden (Best Effort, Speichern beim Entladen ist nicht garantiert). -->
<svelte:window onpagehide={() => session.stop()} />

<svelte:head>
  <title>{piece.title} · Saxophone Trainer</title>
</svelte:head>

<main class="wide">
  <header>
    <a class="back" href="/stuecke">‹ Alle Melodien</a>
    <h1>{piece.title}{#if perfect.has(piece.id)}<span class="check" title="Schon fehlerfrei gespielt"> ✓</span>{/if}</h1>
    <p class="description">
      {piece.description}
      {#if piece.origin}<span class="origin">{piece.origin} · gemeinfrei</span>{/if}
    </p>
  </header>

  <section class="card" bind:clientWidth={cardWidth}>
    {#each lines as line (line.offset)}
      <PieceStaff
        notes={piece.notes.slice(line.offset, line.end)}
        statuses={session.statuses.slice(line.offset, line.end)}
        heard={session.heard.slice(line.offset, line.end)}
        beatsPerBar={piece.beatsPerBar}
        {beatsPerLine}
        highlightIndex={highlightIndex === null ? null : highlightIndex - line.offset}
        {showMistakes}
      />
    {/each}

    <div class="status" aria-live="polite">
      {#if session.phase === 'done'}
        <span class="result">{session.hits} von {piece.notes.length} richtig</span>
        {#if missedNames.length}
          <small>Daneben: {missedNames.join(', ')}</small>
        {:else}
          <small class="ok">✓ Fehlerfrei – wunderbar!</small>
        {/if}
      {:else if session.phase === 'listening'}
        <small>Note {session.index + 1} von {piece.notes.length} · Live: {detector.reading
            ? `${detector.reading.name}${detector.reading.octave}`
            : '—'}</small>
      {:else if player.isPlaying}
        <small>Hör gut zu …</small>
      {:else}
        <small>Erst anhören, dann selbst spielen.</small>
      {/if}
    </div>
  </section>

  <label class="tempo">
    <span>Vorspiel-Tempo</span>
    <input type="range" min="50" max="160" step="5" bind:value={bpm} />
    <strong>{bpm} ♩/min</strong>
  </label>

  <label class="option">
    <input type="checkbox" class="checkbox" bind:checked={showMistakes} />
    Fehler anzeigen (falsch gespielte Note rot im Notensystem)
  </label>

  <label class="option" class:disabled={!voiceSupported}>
    <input type="checkbox" class="checkbox" bind:checked={voiceControl} disabled={!voiceSupported} />
    <span>
      Sprachsteuerung („Stopp“, „Nochmal“ während einer Runde)
      <small>
        {#if voiceSupported}
          Sprachbefehle werden vom Browser-Hersteller (auf dem iPad: Apple) ausgewertet.
        {:else}
          Auf diesem Browser nicht verfügbar: Die Spracherkennung läuft hier nicht auf dem Gerät.
        {/if}
      </small>
    </span>
  </label>

  <div class="actions">
    <button class="secondary" onclick={togglePlayback} disabled={session.phase === 'listening'}>
      {player.isPlaying ? 'Vorspielen stoppen' : '▶ Vorspielen'}
    </button>
    {#if session.phase === 'listening'}
      <button class="stop" onclick={stopListening}>Beenden</button>
    {:else}
      <button class="start" onclick={startListening} disabled={detector.isStarting || player.isPlaying}>
        {detector.isStarting ? 'Starte Mikrofon …' : session.phase === 'done' ? 'Nochmal spielen' : 'Selbst spielen'}
      </button>
    {/if}
  </div>

  {#if detector.errorMessage}
    <p class="error" role="alert">{detector.errorMessage}</p>
  {/if}

  {#if voice.errorMessage}
    <p class="error" role="alert">{voice.errorMessage}</p>
  {/if}

  <p class="hint">
    Du bestimmst das Tempo: Jeder Ton, den du spielst, zählt sofort für die aktuelle Note – richtig oder
    falsch – und dann ist die nächste dran. Denselben Ton zweimal hintereinander spielst du mit kurzem
    Absetzen. Notenwerte (Halbe, Ganze) werden angezeigt und vorgespielt, aber nicht bewertet. Vorgespielt wird so, wie es auf dem Tenorsax klingt. Fehlerfrei gespielte Melodien bekommen
    ein Häkchen. Jeder Durchgang wird auf diesem Gerät gespeichert, damit die App später deine Problemstellen findet. In die Noten-Statistik zählen Melodien nicht. Mit eingeschalteter Sprachsteuerung beendet „Stopp“ die laufende Runde und „Nochmal“ beginnt sie von vorn.
  </p>
</main>

<style>
  main.wide { width: min(100% - 32px, 860px); }
  header { margin-bottom: 12px; }
  .back { color: #8fb6f4; text-decoration: none; font-size: 14px; }
  h1 { margin: 6px 0 4px; font-size: clamp(24px, 6vw, 32px); letter-spacing: -.03em; }
  .description { color: #c3d0e2; font-size: 14px; margin: 0; }
  .origin { display: block; color: #8fa2bc; font-size: 12px; margin-top: 2px; }
  .card { background: linear-gradient(145deg, #1d2b42, #172338); border: 1px solid #34445e; border-radius: 24px; padding: 8px 12px 14px; }
  .status { display: flex; flex-direction: column; align-items: center; min-height: 52px; margin-top: 6px; text-align: center; }
  .status small { color: #a9bad1; font-size: 14px; }
  .result { font-size: 28px; font-weight: 750; }
  .ok { color: #46d49a !important; }
  .check { color: #46d49a; }
  .tempo { display: flex; align-items: center; gap: 12px; margin-top: 14px; color: #c3d0e2; font-size: 14px; }
  .tempo input { flex: 1; accent-color: #8fb6f4; }
  .tempo strong { min-width: 84px; text-align: right; font-variant-numeric: tabular-nums; }
  .option { display: flex; align-items: center; gap: 10px; margin-top: 14px; color: #c3d0e2; font-size: 14px; cursor: pointer; }
  .option small { display: block; color: #8fa2bc; font-size: 12px; margin-top: 2px; }
  .option.disabled { opacity: .6; cursor: default; }
  .actions { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 14px; }
  .actions button { appearance: none; border: 0; border-radius: 13px; padding: 16px 18px; color: #081522; font-size: 16px; font-weight: 700; cursor: pointer; }
  .secondary { background: #8fb6f4; }
  .start { background: #77e0b3; }
  .stop { background: #f0b6aa; }
  .actions button:disabled { opacity: .5; }
  .error { color: #ffb6a9; font-size: 13px; }
  .hint { color: #8fa2bc; font-size: 12px; line-height: 1.6; margin-top: 16px; }
</style>
