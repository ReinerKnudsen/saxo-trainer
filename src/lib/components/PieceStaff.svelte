<!--
  Eine Notenzeile einer Melodie: Violinschlüssel, Noten, Taktstriche.
  Jede Note wird nach ihrem Zustand eingefärbt (offen, aktuell, richtig, falsch).
  Mit `showMistakes` erscheint bei Fehlern zusätzlich der gespielte Ton als rote Note
  (ohne Hals, leicht nach rechts versetzt) und sein Name darunter. Die verfehlte
  Note der Melodie wird dann grau, damit man beide unterscheiden kann.

  Die Seite teilt eine Melodie in Zeilen à zwei Takte; diese Komponente zeichnet eine Zeile.
  Der Platz richtet sich nach den Schlägen: Eine Halbe bekommt doppelt so viel Platz
  wie eine Viertel. Dadurch sind alle Zeilen gleich breit und die Takte stehen untereinander.
-->
<script lang="ts">
  import type { WrittenNote } from '$lib/music/notes';
  import type { PieceNote } from '$lib/pieces/pieces';
  import type { NoteStatus } from '$lib/pieces/piece-session.svelte';
  import NoteGlyph from './NoteGlyph.svelte';
  import { BOTTOM_LINE_Y, STAFF_LINE_YS } from './staff-geometry';

  type Props = {
    notes: PieceNote[];
    statuses: NoteStatus[];
    /** Falsch gehörte Töne, gleiche Reihenfolge wie `notes`. */
    heard: (WrittenNote | null)[];
    beatsPerBar: number;
    /** Schläge, für die die Zeile Platz bietet (volle Zeilen = 2 Takte). */
    beatsPerLine: number;
    /** Diese Note blau hervorheben (nächste zu spielende oder gerade vorgespielte). */
    highlightIndex?: number | null;
    /** Falsch gespielte Töne als rote Note einzeichnen. */
    showMistakes?: boolean;
  };

  let { notes, statuses, heard, beatsPerBar, beatsPerLine, highlightIndex = null, showMistakes = false }: Props =
    $props();

  const FIRST_NOTE_X = 100;
  const BEAT_SPACING = 46; // Platz pro Schlag
  const BAR_GAP = 18; // zusätzlicher Platz um den Taktstrich

  const COLOR = { pending: '#f7fbff', hit: '#46d49a', miss: '#ff5a4f', highlight: '#8fb6f4' } as const;
  const MISSED_TARGET_COLOR = '#7d8ba0'; // grau: "das wäre richtig gewesen"
  const WRONG_OFFSET_X = 16;

  /** x-Position für einen Schlag (0 = erster Schlag der Zeile). */
  function xForBeat(beat: number) {
    return FIRST_NOTE_X + beat * BEAT_SPACING + Math.floor(beat / beatsPerBar) * BAR_GAP;
  }

  /** Startschlag jeder Note: Summe der Längen aller Noten davor. */
  const startBeats = $derived.by(() => {
    let beat = 0;
    return notes.map((n) => {
      const start = beat;
      beat += n.beats;
      return start;
    });
  });

  const usedBeats = $derived(notes.reduce((sum, n) => sum + n.beats, 0));
  const width = $derived(xForBeat(beatsPerLine - 1) + 50);
  /** Taktstriche nach jedem vollen Takt der Zeile; der letzte steht am Ende der Noten. */
  const barLines = $derived.by(() => {
    const xs: number[] = [];
    for (let beat = beatsPerBar; beat <= usedBeats; beat += beatsPerBar) {
      xs.push(beat === beatsPerLine ? width - 10 : (xForBeat(beat - 1) + xForBeat(beat)) / 2);
    }
    return xs;
  });

  function glyphValue(beats: number) {
    return beats >= 4 ? 'whole' : beats >= 2 ? 'half' : 'quarter';
  }

  const VALUE_NAMES: Record<number, string> = { 1: 'Viertel', 2: 'Halbe', 3: 'punktierte Halbe', 4: 'Ganze' };
  /**
   * Für Screenreader: „Notenzeile: C4 Viertel, D4 Viertel, G4 Halbe“.
   * Die Video-Skripte unter videos/ lesen hier ab, welche Töne sie spielen müssen.
   */
  const label = $derived(
    `Notenzeile: ${notes.map((n) => `${n.name}${n.octave} ${VALUE_NAMES[n.beats] ?? `${n.beats} Schläge`}`).join(', ')}`
  );
</script>

<svg viewBox="0 22 {width} 170" role="img" aria-label={label}>
  {#each STAFF_LINE_YS as y}
    <line x1="10" x2={barLines.at(-1) ?? width - 10} y1={y} y2={y} class="line" />
  {/each}
  <text x="14" y={BOTTOM_LINE_Y + 14} class="clef">𝄞</text>
  {#each barLines as x}
    <line x1={x} x2={x} y1={STAFF_LINE_YS[4]} y2={STAFF_LINE_YS[0]} class="bar" />
  {/each}

  {#each notes as note, i}
    {@const status = statuses[i] ?? 'pending'}
    {@const wrong = showMistakes ? heard[i] : null}
    {@const color = i === highlightIndex ? COLOR.highlight : wrong ? MISSED_TARGET_COLOR : COLOR[status]}
    {@const x = xForBeat(startBeats[i])}
    <NoteGlyph {note} {x} {color} value={glyphValue(note.beats)} dotted={note.beats === 3} />
    {#if wrong}
      <NoteGlyph note={wrong} x={x + WRONG_OFFSET_X} color={COLOR.miss} value="quarter" noStem />
      <text x={x + WRONG_OFFSET_X / 2} y="188" class="heard">{wrong.name}{wrong.octave}</text>
    {/if}
  {/each}
</svg>

<style>
  svg { width: 100%; display: block; }
  .line { stroke: #c9d6e8; stroke-width: 1.4; }
  .bar { stroke: #c9d6e8; stroke-width: 1.6; }
  .clef { font-size: 86px; fill: #e6eef9; font-family: 'Apple Symbols', 'Noto Music', 'Segoe UI Symbol', serif; }
  .heard { fill: #ff5a4f; font-size: 13px; font-weight: 700; text-anchor: middle; }
</style>
