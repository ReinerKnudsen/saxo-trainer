// Tonhöhenerkennung mit dem YIN-Verfahren (de Cheveigné & Kawahara, 2002).
//
// Idee: Ein Ton mit fester Tonhöhe ist periodisch. Wir verschieben das Signal gegen sich
// selbst um "tau" Samples und messen, wie ähnlich es dann ist. Bei tau = eine Periode
// ist der Unterschied minimal → Frequenz = sampleRate / tau.
// YIN ist robuster als eine reine FFT, weil die Obertöne des Saxophons (oft lauter als
// der Grundton) weniger leicht zu Oktavfehlern führen.
//
// Die Funktion ist "rein" (keine Seiteneffekte), damit man sie später leicht in einen
// Web Worker verschieben oder testen kann.

export type YinResult = {
  frequency: number;
  /** 0..1 – wie eindeutig die Periode war. */
  clarity: number;
};

/** Frequenzbereich, in dem wir suchen. Tenorsax klingend: ca. 100 Hz bis 700 Hz. */
const MIN_FREQUENCY = 45;
const MAX_FREQUENCY = 1200;
export function rms(buffer: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < buffer.length; i++) sum += buffer[i] * buffer[i];
  return Math.sqrt(sum / buffer.length);
}

export function yinPitch(buffer: Float32Array, sampleRate: number): YinResult | null {
  const halfLength = Math.floor(buffer.length / 2);
  const minTau = Math.max(2, Math.floor(sampleRate / MAX_FREQUENCY));
  const maxTau = Math.min(halfLength - 1, Math.floor(sampleRate / MIN_FREQUENCY));

  // Schritt 1: Differenzfunktion – wie stark weicht das Signal von sich selbst ab,
  // wenn man es um tau verschiebt?
  const difference = new Float32Array(maxTau + 1);
  for (let tau = 1; tau <= maxTau; tau++) {
    let sum = 0;
    for (let i = 0; i < halfLength; i++) {
      const delta = buffer[i] - buffer[i + tau];
      sum += delta * delta;
    }
    difference[tau] = sum;
  }

  // Schritt 2: "kumulativ normierte" Differenz. Macht die Werte vergleichbar und
  // verhindert, dass tau = 0 (trivial perfekt) gewinnt.
  const cmnd = new Float32Array(maxTau + 1);
  cmnd[0] = 1;
  let runningSum = 0;
  for (let tau = 1; tau <= maxTau; tau++) {
    runningSum += difference[tau];
    cmnd[tau] = runningSum === 0 ? 1 : (difference[tau] * tau) / runningSum;
  }

  // Schritt 3: Das ERSTE tau unter der Schwelle nehmen (nicht das globale Minimum).
  // Das kleinste passende tau ist die höchste plausible Frequenz → vermeidet,
  // dass wir eine Oktave zu tief landen.
  const threshold = 0.16;
  let candidate = -1;
  for (let tau = minTau; tau <= maxTau; tau++) {
    if (cmnd[tau] < threshold) {
      while (tau + 1 <= maxTau && cmnd[tau + 1] < cmnd[tau]) tau++;
      candidate = tau;
      break;
    }
  }

  // Fallback: kein tau unter der Schwelle → globales Minimum, aber nur wenn es halbwegs gut ist.
  if (candidate === -1) {
    let best = 1;
    for (let tau = minTau; tau <= maxTau; tau++) {
      if (cmnd[tau] < best) {
        best = cmnd[tau];
        candidate = tau;
      }
    }
    if (candidate === -1 || best > 0.3) return null;
  }

  // Schritt 4: Parabel-Interpolation zwischen den Nachbarwerten → Genauigkeit unter
  // einem Sample, wichtig für die Cent-Anzeige.
  const left = candidate > minTau ? cmnd[candidate - 1] : cmnd[candidate];
  const center = cmnd[candidate];
  const right = candidate < maxTau ? cmnd[candidate + 1] : cmnd[candidate];
  const denominator = 2 * (2 * center - right - left);
  const shift = denominator === 0 ? 0 : (right - left) / denominator;
  const refinedTau = candidate + Math.max(-1, Math.min(1, shift));

  const frequency = sampleRate / refinedTau;
  const clarity = Math.max(0, Math.min(1, 1 - center));
  if (!Number.isFinite(frequency) || frequency < MIN_FREQUENCY || frequency > MAX_FREQUENCY) return null;
  return { frequency, clarity };
}
