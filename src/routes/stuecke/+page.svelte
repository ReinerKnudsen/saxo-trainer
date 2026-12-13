<!--
  Melodien-Auswahl. Ein Tipp auf eine Melodie öffnet ihre Notenansicht (/stuecke/<id>).
  Das Häkchen zeigt Melodien, die schon einmal fehlerfrei gespielt wurden.
-->
<script lang="ts">
  import { KNOWN_PIECES, OWN_PIECES } from '$lib/pieces/pieces';
  import { loadPerfectPieces } from '$lib/pieces/perfect-pieces';

  const perfect = loadPerfectPieces();
  const LEVEL_LABEL = { 1: 'leicht', 2: 'mittel', 3: 'schwerer' } as const;
  const GROUPS = [
    { title: 'Bekannte Melodien', pieces: KNOWN_PIECES },
    { title: 'Eigene Melodien', pieces: OWN_PIECES }
  ];
</script>

<svelte:head>
  <title>Melodien · Saxophone Trainer</title>
</svelte:head>

<main>
  <header>
    <div class="eyebrow">MELODIEN · DU BESTIMMST DAS TEMPO</div>
    <h1>Melodien</h1>
  </header>

  {#each GROUPS as group}
    <h2>{group.title}</h2>
    <div class="list">
      {#each group.pieces as p (p.id)}
        <a class="piece" href="/stuecke/{p.id}">
          <span class="top">
            <strong>{p.title}</strong>
            {#if perfect.has(p.id)}<span class="check" title="Schon fehlerfrei gespielt">✓</span>{/if}
          </span>
          <small class="level level-{p.level}">{LEVEL_LABEL[p.level]}</small>
          <span class="description">{p.description}</span>
        </a>
      {/each}
    </div>
  {/each}
</main>

<style>
  header { margin-bottom: 8px; }
  .eyebrow { color: #8fa4c4; font-size: 11px; font-weight: 700; letter-spacing: .16em; }
  h1 { margin: 8px 0 0; font-size: clamp(28px, 7vw, 38px); letter-spacing: -.03em; }
  h2 { color: #8fa4c4; font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; margin: 22px 0 10px; }
  .list { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 10px; }
  .piece { display: flex; flex-direction: column; gap: 4px; background: #182438; border: 1px solid #2c3b53; border-radius: 16px; padding: 14px 16px; color: #eef3fb; text-decoration: none; }
  .piece:active { background: #1d2b42; border-color: #8fb6f4; }
  .top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
  .top strong { font-size: 16px; }
  .check { color: #46d49a; font-weight: 800; font-size: 18px; }
  .level { font-size: 11px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; }
  .level-1 { color: #46d49a; }
  .level-2 { color: #f5d34f; }
  .level-3 { color: #f59a42; }
  .description { color: #a9bad1; font-size: 13px; line-height: 1.45; }
</style>
