<!--
  Eine Note samt Hilfslinien und Vorzeichen – als Baustein für jede Notenzeile.
  `value` bestimmt den Notenwert:
    whole   – ganze Note: Kopf mit Loch, ohne Hals (Standard, z. B. im Noten-Blitz)
    half    – halbe Note: Kopf mit Loch, mit Hals
    quarter – Viertelnote: gefüllter Kopf mit Hals
  `dotted` setzt einen Punkt rechts neben den Kopf (z. B. punktierte Halbe = 3 Schläge).

  `namespace="svg"` sagt Svelte: Diese Komponente liefert SVG-Elemente, keine HTML-Elemente.
  Ohne das würde ein <line> hier als HTML-Element erzeugt und im <svg> unsichtbar bleiben.
-->
<svelte:options namespace="svg" />

<script lang="ts">
  import type { WrittenNote } from '$lib/music/notes';
  import { ACCIDENTAL_SYMBOL, ledgerSteps, MIDDLE_LINE_STEP, yForStep } from './staff-geometry';

  type Props = {
    note: WrittenNote;
    x: number;
    /** Füllfarbe von Notenkopf und Vorzeichen, z. B. '#46d49a'. */
    color: string;
    /** Nur Umriss in `color`, innen leer – z. B. für noch nie geübte Noten. */
    hollow?: boolean;
    value?: 'whole' | 'half' | 'quarter';
    dotted?: boolean;
    /** Hals weglassen (z. B. für eine falsch gespielte Note neben der richtigen). */
    noStem?: boolean;
  };

  let { note, x, color, hollow = false, value = 'whole', dotted = false, noStem = false }: Props = $props();

  const y = $derived(yForStep(note.staffStep));
  /** Ab der Mittellinie (H4) zeigt der Hals nach unten, darunter nach oben – wie im Notensatz üblich. */
  const stemDown = $derived(note.staffStep >= MIDDLE_LINE_STEP);
  const hasStem = $derived(value !== 'whole' && !noStem);
  /** Punkt steht immer in einem Zwischenraum: Liegt der Kopf auf einer Linie, rückt er eine halbe Stufe hoch. */
  const dotY = $derived(note.staffStep % 2 === 0 ? yForStep(note.staffStep + 1) : y);
</script>

{#each ledgerSteps(note.staffStep) as step}
  <line x1={x - 20} x2={x + 20} y1={yForStep(step)} y2={yForStep(step)} class="line" />
{/each}
{#if note.accidental}
  <text x={x - 30} y={y + 8} class="accidental" style:fill={color}>{ACCIDENTAL_SYMBOL[note.accidental]}</text>
{/if}
{#if hasStem}
  <line
    x1={stemDown ? x - 10 : x + 10}
    x2={stemDown ? x - 10 : x + 10}
    y1={y}
    y2={stemDown ? y + 50 : y - 50}
    class="stem"
    style:stroke={color}
  />
{/if}
<!-- Notenkopf: leicht schräges Oval. -->
<g transform="translate({x} {y}) rotate(-20)">
  {#if value === 'quarter'}
    <ellipse rx="10.5" ry="7.5" class="notehead" style:fill={color} />
  {:else if hollow}
    <ellipse rx="11" ry="7.5" class="notehead outline" style:stroke={color} />
  {:else}
    <ellipse rx="11" ry="7.5" class="notehead" style:fill={color} />
    <ellipse rx="6" ry="3.6" class="hole" />
  {/if}
</g>
{#if dotted}
  <circle cx={x + 17} cy={dotY} r="2.6" style:fill={color} />
{/if}

<style>
  .line { stroke: #c9d6e8; stroke-width: 1.4; }
  .notehead { transition: fill 0.15s; }
  .stem { stroke-width: 1.6; transition: stroke 0.15s; }
  .outline { fill: none; stroke-width: 1.6; stroke-dasharray: 3 2.5; }
  .hole { fill: #1a273c; transform: rotate(40deg); }
  .accidental { font-size: 24px; text-anchor: middle; }
</style>
