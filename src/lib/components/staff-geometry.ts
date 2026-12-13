// Geometrie des Notensystems, geteilt von allen Notenzeilen-Komponenten.
//
// Jede Note hat einen `staffStep` (siehe notes.ts). Linie und Zwischenraum liegen
// jeweils einen halben Linienabstand auseinander. Bezugspunkt ist das E4 auf der
// untersten Linie.

export const LINE_GAP = 16; // Abstand zwischen zwei Notenlinien in SVG-Einheiten
export const BOTTOM_LINE_Y = 130; // y der untersten Linie (E4)
export const BOTTOM_LINE_STEP = 4 * 7 + 2; // staffStep von E4 (Oktave 4, Buchstabe E = Index 2)
export const TOP_LINE_STEP = BOTTOM_LINE_STEP + 8; // F5
export const MIDDLE_LINE_STEP = BOTTOM_LINE_STEP + 4; // H4

export const ACCIDENTAL_SYMBOL = { sharp: '♯', flat: '♭' } as const;

export function yForStep(step: number) {
  return BOTTOM_LINE_Y - (step - BOTTOM_LINE_STEP) * (LINE_GAP / 2);
}

/** y-Werte der fünf Notenlinien, von unten nach oben. */
export const STAFF_LINE_YS = [0, 1, 2, 3, 4].map((i) => BOTTOM_LINE_Y - i * LINE_GAP);

/**
 * Hilfslinien liegen auf jeder "Linien-Position" (gerader Abstand zur untersten Linie)
 * zwischen dem System und der Note. Beispiel: C4 (Step 28) → eine Hilfslinie bei 28.
 */
export function ledgerSteps(staffStep: number) {
  const steps: number[] = [];
  for (let s = BOTTOM_LINE_STEP - 2; s >= staffStep; s -= 2) steps.push(s);
  for (let s = TOP_LINE_STEP + 2; s <= staffStep; s += 2) steps.push(s);
  return steps;
}
