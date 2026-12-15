<!--
  Statistik: Wie sicher sitzt jede Note?
  Oben das Notensystem mit farbigen Noten, darunter dieselben Zahlen als Tabelle.
-->
<script lang="ts">
  import MasteryStaff from '$lib/components/MasteryStaff.svelte';
  import { PRACTICE_NOTES } from '$lib/trainer/session.svelte';
  import { exportAttemptsJson, importAttemptsJson, loadAttempts } from '$lib/trainer/results-store';
  import {
    isBackupDue,
    isStoragePersisted,
    loadLastBackupAt,
    saveLastBackupAt
  } from '$lib/trainer/storage-protection';
  import { MASTERY_INFO, statsPerNote, type Mastery } from '$lib/trainer/statistics';

  // Ein Promise direkt im Template auflösen ({#await} unten) – Svelte zeigt solange
  // "Lade …" an. Das geht ohne onMount, weil die App nur im Browser läuft (ssr = false).
  // $state, damit wir nach einem Import einfach neu laden können: neues Promise zuweisen → {#await} läuft neu.
  let statsPromise = $state(loadStats());

  function loadStats() {
    return loadAttempts().then((attempts) => ({
      total: attempts.length,
      perNote: statsPerNote(PRACTICE_NOTES, attempts)
    }));
  }

  let persistedPromise = isStoragePersisted();
  let lastBackupAt = $state(loadLastBackupAt());
  const backupDue = $derived(isBackupDue(lastBackupAt, Date.now()));

  /** Rückmeldung unter den Buttons, z. B. "12 Versuche importiert." */
  let backupMessage = $state('');

  // Download ohne Server: Text → Blob (Datei im Speicher) → unsichtbarer Link → klicken.
  async function exportBackup() {
    const json = await exportAttemptsJson();
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `saxophon-trainer-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    const now = Date.now();
    saveLastBackupAt(now);
    lastBackupAt = now;
    backupMessage = 'Sicherung heruntergeladen.';
  }

  async function importBackup(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const added = await importAttemptsJson(await file.text());
      backupMessage = added === 0 ? 'Nichts Neues – alle Versuche waren schon gespeichert.' : `${added} Versuche importiert.`;
      statsPromise = loadStats();
    } catch (error) {
      backupMessage = error instanceof Error ? error.message : 'Import fehlgeschlagen.';
    } finally {
      input.value = ''; // damit dieselbe Datei nochmal gewählt werden kann
    }
  }

  const legend = Object.entries(MASTERY_INFO) as [Mastery, (typeof MASTERY_INFO)[Mastery]][];

  const percent = (rate: number | null) => (rate === null ? '–' : `${Math.round(rate * 100)} %`);
  const seconds = (ms: number | null) =>
    ms === null
      ? '–'
      : `${(ms / 1000).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;
</script>

<svelte:head>
  <title>Statistik · Saxophone Trainer</title>
</svelte:head>

<main>
  <header>
    <div class="eyebrow">LERNSTAND</div>
    <h1>Statistik</h1>
  </header>

  {#await statsPromise}
    <p class="muted">Lade Ergebnisse …</p>
  {:then stats}
    <section class="card">
      <MasteryStaff stats={stats.perNote} />
      <ul class="legend">
        {#each legend as [key, info] (key)}
          <li><span class="dot" class:hollow={info.hollow} style:--dot={info.color}></span>{info.label} <small>{info.range}</small></li>
        {/each}
      </ul>
    </section>

    <p class="muted">{stats.total} gespielte Noten insgesamt.</p>

    <table>
      <thead>
        <tr><th>Note</th><th>Gespielt</th><th>Richtig</th><th>Quote</th><th>Ø Zeit</th></tr>
      </thead>
      <tbody>
        {#each stats.perNote as s (s.note.midi)}
          <tr>
            <td><span class="dot" class:hollow={MASTERY_INFO[s.mastery].hollow} style:--dot={MASTERY_INFO[s.mastery].color}></span>{s.note.name}{s.note.octave}</td>
            <td>{s.played}</td>
            <td>{s.hits}</td>
            <td>{percent(s.rate)}</td>
            <td>{seconds(s.avgReactionMs)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {:catch error}
    <p class="error" role="alert">Ergebnisse konnten nicht geladen werden: {error.message}</p>
  {/await}

  <section class="backup">
    <h2>Sicherung</h2>
    {#await persistedPromise then persisted}
      {#if persisted}
        <p class="status ok">Deine Daten sind dauerhaft gespeichert.</p>
      {:else}
        <p class="status warn">Safari kann deine Daten löschen, wenn du die App etwa 7 Tage nicht öffnest. Leg die App auf den Home-Bildschirm und mach regelmäßig eine Sicherung.</p>
        <p class="muted">Teilen → Zum Home-Bildschirm. Die Home-Bildschirm-App hat einen eigenen Speicher: Vorher hier sichern, dann dort ‚JSON einlesen‘.</p>
      {/if}
    {/await}
    {#if backupDue}
      <div class="reminder" role="status">
        <span>Du hast länger nicht gesichert.</span>
        <button onclick={exportBackup}>Jetzt sichern</button>
      </div>
    {/if}
    <div class="backup-buttons">
      <button onclick={exportBackup}>Als JSON sichern</button>
      <!-- Ein <label> um ein verstecktes Datei-Feld sieht aus wie ein Button und öffnet die Dateiauswahl. -->
      <label class="button">
        JSON einlesen
        <input type="file" accept="application/json,.json" onchange={importBackup} hidden />
      </label>
    </div>
    {#if backupMessage}<p class="muted" aria-live="polite">{backupMessage}</p>{/if}
  </section>
</main>

<style>
  header { margin-bottom: 16px; }
  .eyebrow { color: #8fa4c4; font-size: 11px; font-weight: 700; letter-spacing: .16em; }
  h1 { margin: 8px 0 0; font-size: clamp(28px, 7vw, 38px); letter-spacing: -.03em; }
  .card { background: linear-gradient(145deg, #1d2b42, #172338); border: 1px solid #34445e; border-radius: 24px; padding: 16px; }
  .legend { display: flex; flex-wrap: wrap; gap: 8px 16px; list-style: none; padding: 0; margin: 12px 0 0; font-size: 13px; color: #c3d0e2; }
  .legend small { color: #8fa2bc; }
  .dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 7px; background: var(--dot); }
  .dot.hollow { background: none; border: 1.5px dashed var(--dot); }
  .muted { color: #8fa2bc; font-size: 13px; }
  .error { color: #ffb6a9; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; font-variant-numeric: tabular-nums; }
  th { text-align: left; color: #9eafc8; font-weight: 600; font-size: 12px; padding: 8px 10px; border-bottom: 1px solid #34445e; }
  td { padding: 8px 10px; border-bottom: 1px solid #1d2b42; }
  .backup { margin-top: 24px; }
  h2 { font-size: 16px; margin: 0 0 10px; }
  .backup-buttons { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  button, .button { appearance: none; border: 0; border-radius: 13px; padding: 14px; background: #8fb6f4; color: #081522; font-size: 15px; font-weight: 700; text-align: center; cursor: pointer; }
  .status { font-size: 14px; margin: 0 0 8px; }
  .status.ok { color: #77e0b3; }
  .status.warn { color: #f5d27a; }
  .reminder { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; padding: 12px 14px; border: 1px solid #f5d27a; border-radius: 13px; font-size: 14px; }
  .reminder button { padding: 10px 14px; flex: none; }
  th:not(:first-child), td:not(:first-child) { text-align: right; }
</style>
