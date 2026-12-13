<!--
  Notenzeile mit allen Übungsnoten nebeneinander, jede eingefärbt nach Trefferquote.
  Darunter steht der Notenname, damit man nicht zählen muss.
-->
<script lang="ts">
  import { MASTERY_INFO, type NoteStats } from '$lib/trainer/statistics';
  import NoteGlyph from './NoteGlyph.svelte';
  import { BOTTOM_LINE_Y, STAFF_LINE_YS } from './staff-geometry';

  let { stats }: { stats: NoteStats[] } = $props();

  const FIRST_NOTE_X = 95; // rechts neben dem Violinschlüssel
  const NOTE_SPACING = 40; // genug Platz, dass sich Hilfslinien nicht berühren
  const width = $derived(FIRST_NOTE_X + stats.length * NOTE_SPACING);
</script>

<svg viewBox="0 0 {width} 200" role="img" aria-label="Notensystem mit Trefferquote pro Note">
  {#each STAFF_LINE_YS as y}
    <line x1="10" x2={width - 10} y1={y} y2={y} class="line" />
  {/each}
  <text x="14" y={BOTTOM_LINE_Y + 14} class="clef">𝄞</text>

  {#each stats as s, i (s.note.midi)}
    {@const x = FIRST_NOTE_X + i * NOTE_SPACING}
    {@const info = MASTERY_INFO[s.mastery]}
    <NoteGlyph note={s.note} {x} color={info.color} hollow={info.hollow} />
    <text {x} y="194" class="label">{s.note.name}{s.note.octave}</text>
  {/each}
</svg>

<style>
  svg { width: 100%; display: block; }
  .line { stroke: #c9d6e8; stroke-width: 1.4; }
  .clef { font-size: 86px; fill: #e6eef9; font-family: 'Apple Symbols', 'Noto Music', 'Segoe UI Symbol', serif; }
  .label { fill: #9eafc8; font-size: 12px; text-anchor: middle; }
</style>
