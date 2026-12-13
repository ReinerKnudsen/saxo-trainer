<!--
  Notenzeile im Violinschlüssel mit einer einzelnen Note (ganze Note).

  Warum selbst gezeichnet statt einer Bibliothek (VexFlow, abcjs …)?
  Für eine einzelne Note reichen 5 Linien, ein Kreis und ggf. Hilfslinien. Das ist
  einfacher zu verstehen und anzupassen als eine große Notensatz-Bibliothek.
  Wenn wir später Notenfolgen mit Rhythmus brauchen, prüfen wir VexFlow erneut.

  Positionierung und Note selbst: siehe staff-geometry.ts und NoteGlyph.svelte.
-->
<script lang="ts">
  import type { WrittenNote } from '$lib/music/notes';
  import NoteGlyph from './NoteGlyph.svelte';
  import { BOTTOM_LINE_Y, STAFF_LINE_YS } from './staff-geometry';

  type Props = {
    /** Die Note, die gespielt werden soll (in der Mitte). */
    note: WrittenNote | null;
    feedback?: 'neutral' | 'hit' | 'miss';
    /** Optional: die gerade gespielte, falsche Note – rot am linken Rand. */
    wrongNote?: WrittenNote | null;
  };

  // Svelte 5: Props werden mit $props() entgegengenommen.
  let { note, feedback = 'neutral', wrongNote = null }: Props = $props();

  const NOTE_X = 175;
  const WRONG_NOTE_X = 100; // direkt rechts neben dem Violinschlüssel
  const WIDTH = 280;
  const FEEDBACK_COLOR = { neutral: '#f7fbff', hit: '#46d49a', miss: '#f08a78' } as const;
  const WRONG_COLOR = '#ff5a4f';
</script>

<!-- aria-label mit Oktave („Note C4“): Screenreader sollen C4 und C5 unterscheiden können.
     Die Video-Skripte unter videos/ lesen die Zielnote ebenfalls hier ab. -->
<svg viewBox="0 0 {WIDTH} 200" role="img" aria-label={note ? `Note ${note.name}${note.octave}` : 'Leeres Notensystem'}>
  {#each STAFF_LINE_YS as y}
    <line x1="10" x2={WIDTH - 10} y1={y} y2={y} class="line" />
  {/each}

  <!-- Violinschlüssel als Unicode-Zeichen. Die Schleife des Schlüssels muss die G-Linie
       (2. Linie von unten) umschließen; die Werte sind auf iOS/macOS abgestimmt. -->
  <text x="14" y={BOTTOM_LINE_Y + 14} class="clef">𝄞</text>

  {#if note}
    <NoteGlyph {note} x={NOTE_X} color={FEEDBACK_COLOR[feedback]} />
  {/if}

  {#if wrongNote}
    <NoteGlyph note={wrongNote} x={WRONG_NOTE_X} color={WRONG_COLOR} />
    <text x={WRONG_NOTE_X} y="194" class="wrong-label">{wrongNote.name}{wrongNote.octave}</text>
  {/if}
</svg>

<style>
  svg { width: 100%; max-width: 420px; display: block; margin: 0 auto; }
  .line { stroke: #c9d6e8; stroke-width: 1.4; }
  .clef { font-size: 86px; fill: #e6eef9; font-family: 'Apple Symbols', 'Noto Music', 'Segoe UI Symbol', serif; }
  .wrong-label { fill: #ff5a4f; font-size: 15px; font-weight: 700; text-anchor: middle; }
</style>
