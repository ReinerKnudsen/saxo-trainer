// Tests für die Tonhöhenerkennung. Wir erzeugen synthetische Sinuswellen, deren
// Frequenz wir genau kennen, und prüfen, ob YIN sie wiederfindet.

import { describe, it, expect } from 'vitest';
import { rms, yinPitch } from '$lib/audio/yin';

const SAMPLE_RATE = 44100;
const SIZE = 2048;

/** Sinus-Puffer mit gegebener Frequenz und Amplitude. */
function sine(frequency: number, amplitude = 0.5): Float32Array {
  const buffer = new Float32Array(SIZE);
  for (let i = 0; i < SIZE; i++) buffer[i] = amplitude * Math.sin((2 * Math.PI * frequency * i) / SAMPLE_RATE);
  return buffer;
}

describe('rms', () => {
  it('ist 0 bei Stille', () => {
    expect(rms(new Float32Array(SIZE))).toBe(0);
  });
  it('ist amplitude / √2 bei einem Sinus', () => {
    expect(rms(sine(440, 1))).toBeCloseTo(Math.SQRT1_2, 2);
  });
});

describe('yinPitch', () => {
  it.each([220, 440])('erkennt %i Hz auf ±1 % genau', (frequency) => {
    const result = yinPitch(sine(frequency), SAMPLE_RATE);
    expect(result).not.toBeNull();
    expect(Math.abs(result!.frequency - frequency) / frequency).toBeLessThan(0.01);
    expect(result!.clarity).toBeGreaterThan(0.9);
  });
  it('liefert bei Stille null', () => {
    expect(yinPitch(new Float32Array(SIZE), SAMPLE_RATE)).toBeNull();
  });
});
