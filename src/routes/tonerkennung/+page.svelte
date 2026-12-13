<!--
  v0.1 – Tonerkennung: zeigt einfach an, welchen Ton das Mikrofon hört.
  Bleibt als Testseite erhalten, um die Erkennung unabhängig vom Trainer zu prüfen
  (z. B. tiefe/hohe Töne, leises Spiel, anderes Mikrofon).
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { PitchDetector, type Reading } from '$lib/audio/pitch-detector.svelte';
  import { noteName, octaveOf, TENOR_SAX_TRANSPOSITION } from '$lib/music/notes';

  const detector = new PitchDetector();

  // Der Detektor meldet null, sobald es still/unsicher ist. Zum Ablesen ist es angenehmer,
  // den zuletzt erkannten Ton stehen zu lassen – deshalb merken wir ihn uns hier.
  let lastReading = $state<Reading | null>(null);
  detector.onReading = (reading) => {
    if (reading) lastReading = reading;
  };

  // Beim Verlassen der Seite das Mikrofon freigeben (sonst bleibt der rote Punkt in Safari an).
  onMount(() => () => void detector.stop());

  const statusMessage = $derived(
    !detector.isRunning ? 'Mikrofon aus' : detector.reading ? 'Ton erkannt' : 'Höre zu – spiele einen einzelnen Ton'
  );
  const soundingName = $derived.by(() => {
    if (!lastReading) return '—';
    // Klingender Ton = notiert minus Transposition (große None = 14 Halbtöne).
    const midi = lastReading.writtenMidi - TENOR_SAX_TRANSPOSITION;
    return `${noteName(midi)}${octaveOf(midi)}`;
  });
</script>

<svelte:head>
  <title>Tonerkennung – Saxophone Trainer</title>
</svelte:head>

<main>
  <header>
    <div class="eyebrow">VERSION 0.1 · AUDIO-TEST</div>
    <h1>Tonerkennung</h1>
    <p class="subtitle">Spiele einen Ton. Ich sage dir, welcher es ist.</p>
  </header>

  <section class="pitch-card" aria-live="polite">
    <div class="pitch-label">Notierter Ton · B-Tenorsaxophon</div>
    <div class="main-note">
      {#if lastReading}{lastReading.name}<span class="octave">{lastReading.octave}</span>{:else}—{/if}
    </div>
    <div class="pitch-detail">
      {#if lastReading}
        <span>{lastReading.cents > 0 ? '+' : ''}{lastReading.cents} Cent</span>
      {:else}
        <span>Warte auf einen Ton</span>
      {/if}
    </div>
    <div class="divider"></div>
    <div class="secondary-grid">
      <div>
        <div class="small-label">Klingender Ton</div>
        <div class="secondary-value">{soundingName}</div>
      </div>
      <div>
        <div class="small-label">Gemessene Frequenz</div>
        <div class="secondary-value">{lastReading ? `${lastReading.frequency.toFixed(1)} Hz` : '—'}</div>
      </div>
    </div>
  </section>

  <section class="control-panel">
    <div class="status-row">
      <span class:live={detector.isRunning} class="status-dot"></span>
      <span>{statusMessage}</span>
    </div>

    {#if detector.isRunning}
      <button class="stop-button" onclick={() => detector.stop()}>Mikrofon ausschalten</button>
    {:else}
      <button class="start-button" onclick={() => detector.start()} disabled={detector.isStarting}>
        {detector.isStarting ? 'Starte Mikrofon …' : 'Mikrofon aktivieren'}
      </button>
    {/if}

    {#if detector.errorMessage}
      <p class="error" role="alert">{detector.errorMessage}</p>
    {/if}

    <div class="meter-block">
      <div class="meter-heading"><span>Eingangspegel</span><span>{Math.round(detector.level * 100)} %</span></div>
      <div class="meter-track">
        <div class="meter-fill" class:below={detector.level < detector.minLevel} style={`width:${detector.level * 100}%`}></div>
        <div class="threshold-mark" style={`left:${detector.minLevel * 100}%`} title="Stilleschwelle"></div>
      </div>
    </div>
    <label class="meter-block threshold-control">
      <div class="meter-heading"><span>Stilleschwelle</span><span>{Math.round(detector.minLevel * 100)} %</span></div>
      <input type="range" min="0.005" max="0.15" step="0.005" bind:value={detector.minLevel} />
    </label>
    <div class="meter-block">
      <div class="meter-heading"><span>Erkennungsqualität</span><span>{Math.round(detector.clarity * 100)} %</span></div>
      <div class="meter-track"><div class="meter-fill quality" style={`width:${detector.clarity * 100}%`}></div></div>
    </div>
  </section>

  <section class="hint">
    <h2>So testest du es</h2>
    <ol>
      <li>Erlaube den Mikrofonzugriff.</li>
      <li>Spiele einen einzelnen, möglichst gleichmäßigen Ton.</li>
      <li>Halte ihn etwa eine Sekunde und beobachte die Anzeige.</li>
      <li>Teste tiefe und hohe Töne, laut und leise.</li>
    </ol>
    <p>Die Verarbeitung findet vollständig in deinem Browser statt. Es wird kein Audio übertragen oder gespeichert.</p>
  </section>
</main>

<style>
  header { margin-bottom: 26px; }
  .eyebrow { color: #8fa4c4; font-size: 11px; font-weight: 700; letter-spacing: .16em; }
  h1 { margin: 9px 0 6px; font-size: clamp(30px, 8vw, 42px); letter-spacing: -.04em; }
  .subtitle { margin: 0; color: #aab8cc; font-size: 15px; }
  .pitch-card { background: linear-gradient(145deg, #1d2b42, #172338); border: 1px solid #34445e; border-radius: 24px; padding: 25px 22px 22px; text-align: center; box-shadow: 0 18px 48px #050b1570; }
  .pitch-label, .small-label { color: #9eafc8; font-size: 12px; }
  .main-note { font-size: clamp(82px, 24vw, 124px); font-weight: 750; line-height: 1.12; letter-spacing: -.05em; margin: 5px 0 0; color: #f7fbff; }
  .octave { font-size: .35em; color: #9eafc8; letter-spacing: 0; margin-left: .1em; }
  .pitch-detail { color: #a9bad1; min-height: 22px; font-size: 14px; font-variant-numeric: tabular-nums; }
  .divider { height: 1px; background: #40516a; margin: 22px 0 17px; }
  .secondary-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .secondary-value { margin-top: 6px; font-size: 21px; font-weight: 650; font-variant-numeric: tabular-nums; }
  .control-panel, .hint { margin-top: 18px; padding: 20px; background: #182438; border: 1px solid #2c3b53; border-radius: 18px; }
  .status-row { display: flex; align-items: center; gap: 10px; color: #c1ccdc; font-size: 14px; margin-bottom: 15px; }
  .status-dot { width: 9px; height: 9px; border-radius: 50%; background: #77869b; }
  .status-dot.live { background: #46d49a; box-shadow: 0 0 0 5px #46d49a20; }
  button { appearance: none; width: 100%; border: 0; border-radius: 13px; padding: 16px 18px; color: #081522; font-size: 16px; font-weight: 700; cursor: pointer; }
  .start-button { background: #77e0b3; }
  .stop-button { background: #f0b6aa; }
  button:disabled { opacity: .65; cursor: wait; }
  .error { color: #ffb6a9; font-size: 13px; line-height: 1.5; }
  .meter-block { margin-top: 18px; }
  .meter-heading { display: flex; justify-content: space-between; color: #a9b8cb; font-size: 12px; margin-bottom: 7px; }
  .meter-track { position: relative; height: 7px; background: #0e1725; border-radius: 20px; overflow: hidden; }
  .meter-fill.below { background: #6d7b8f; }
  .threshold-mark { position: absolute; top: 0; bottom: 0; width: 2px; background: #f0b6aa; }
  .threshold-control { display: block; }
  .threshold-control input { width: 100%; accent-color: #f0b6aa; }
  .meter-fill { height: 100%; background: #72d9ac; border-radius: inherit; transition: width .12s linear; }
  .meter-fill.quality { background: #8fb6f4; }
  h2 { font-size: 16px; margin: 0 0 12px; }
  ol { color: #c0ccdc; padding-left: 20px; margin: 0; font-size: 14px; line-height: 1.8; }
  .hint p { color: #8fa2bc; font-size: 12px; line-height: 1.6; margin: 14px 0 0; }
</style>
