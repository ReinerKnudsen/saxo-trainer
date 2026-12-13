// Tests für die Musik-Grundlagen: Notennamen, Frequenzen, Transposition, Stammtöne.
// Sie sichern die Rechnung ab, auf der Erkennung und Notenanzeige aufbauen.

import { describe, it, expect } from 'vitest';
import {
  noteName,
  octaveOf,
  midiToFrequency,
  writtenMidiFromFrequency,
  writtenNoteFromMidi,
  naturalNotesBetween
} from '$lib/music/notes';

describe('noteName', () => {
  it('liefert deutsche Namen', () => {
    expect(noteName(60)).toBe('C');
    expect(noteName(63)).toBe('Es');
    expect(noteName(66)).toBe('Fis');
    expect(noteName(70)).toBe('B');
    expect(noteName(71)).toBe('H');
  });
  it('kommt mit negativen MIDI-Nummern klar', () => {
    expect(noteName(-1)).toBe('H');
  });
});

describe('octaveOf', () => {
  it('zählt wissenschaftlich', () => {
    expect(octaveOf(60)).toBe(4);
    expect(octaveOf(59)).toBe(3);
    expect(octaveOf(84)).toBe(6);
  });
});

describe('midiToFrequency', () => {
  it('69 ergibt 440 Hz', () => {
    expect(midiToFrequency(69)).toBeCloseTo(440, 6);
  });
  it('eine Oktave höher verdoppelt die Frequenz', () => {
    expect(midiToFrequency(81)).toBeCloseTo(880, 6);
  });
});

describe('writtenMidiFromFrequency', () => {
  it('klingend 440 Hz ist notiert MIDI 83 (H5)', () => {
    expect(writtenMidiFromFrequency(440)).toBeCloseTo(83, 6);
  });
});

describe('writtenNoteFromMidi', () => {
  it('66 ist Fis mit Kreuz', () => {
    const note = writtenNoteFromMidi(66);
    expect(note.name).toBe('Fis');
    expect(note.accidental).toBe('sharp');
    expect(note.octave).toBe(4);
  });
  it('Stammton hat kein Vorzeichen, E4 liegt auf Step 30', () => {
    const note = writtenNoteFromMidi(64);
    expect(note.accidental).toBeNull();
    expect(note.staffStep).toBe(30);
  });
  it('70 ist B mit b-Vorzeichen', () => {
    expect(writtenNoteFromMidi(70).accidental).toBe('flat');
  });
});

describe('naturalNotesBetween', () => {
  it('liefert von C4 bis C6 genau 15 Stammtöne', () => {
    const notes = naturalNotesBetween(60, 84);
    expect(notes).toHaveLength(15);
    expect(notes.every((n) => n.accidental === null)).toBe(true);
    expect(notes[0].midi).toBe(60);
    expect(notes[14].midi).toBe(84);
  });
});
