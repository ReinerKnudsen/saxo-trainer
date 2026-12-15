import { describe, expect, it } from 'vitest';
import { buildPieceRun } from './piece-run';

describe('buildPieceRun', () => {
  it('komplett gespielt mit einem Fehler: completed und heardMidi auch bei Treffern', () => {
    const run = buildPieceRun({
      pieceId: 'entchen',
      expectedMidi: [60, 62, 67],
      statuses: ['hit', 'hit', 'miss'],
      heardMidi: [60, 62, 66],
      startedAt: 1000,
      endedAt: 2000
    });
    expect(run?.completed).toBe(true);
    expect(run?.range).toEqual({ first: 0, last: 2 });
    expect(run?.notes).toEqual([
      { index: 0, expectedMidi: 60, heardMidi: 60, hit: true },
      { index: 1, expectedMidi: 62, heardMidi: 62, hit: true },
      { index: 2, expectedMidi: 67, heardMidi: 66, hit: false }
    ]);
  });

  it('Beispiel Index 14: erwartet 67, gehört 66, daneben', () => {
    const expectedMidi = Array(16).fill(60);
    expectedMidi[14] = 67;
    const statuses = Array(16).fill('pending');
    const heardMidi = Array(16).fill(null);
    statuses[14] = 'miss';
    heardMidi[14] = 66;
    const run = buildPieceRun({ pieceId: 'entchen', expectedMidi, statuses, heardMidi, startedAt: 0, endedAt: 1 });
    expect(run?.notes).toEqual([{ index: 14, expectedMidi: 67, heardMidi: 66, hit: false }]);
  });

  it('abgebrochen nach 3 von 5 Noten: nur gewertete Noten, range ganze Melodie', () => {
    const run = buildPieceRun({
      pieceId: 'x',
      expectedMidi: [60, 62, 64, 65, 67],
      statuses: ['hit', 'miss', 'hit', 'pending', 'pending'],
      heardMidi: [60, 61, 64, null, null],
      startedAt: 0,
      endedAt: 1
    });
    expect(run?.completed).toBe(false);
    expect(run?.notes.map((n) => n.index)).toEqual([0, 1, 2]);
    expect(run?.range).toEqual({ first: 0, last: 4 });
  });

  it('keine Note gewertet: null', () => {
    const run = buildPieceRun({
      pieceId: 'x',
      expectedMidi: [60, 62],
      statuses: ['pending', 'pending'],
      heardMidi: [null, null],
      startedAt: 0,
      endedAt: 1
    });
    expect(run).toBeNull();
  });

  it('übernimmt pieceId, startedAt und endedAt', () => {
    const run = buildPieceRun({
      pieceId: 'abc',
      expectedMidi: [60],
      statuses: ['hit'],
      heardMidi: [60],
      startedAt: 123,
      endedAt: 456
    });
    expect(run).toMatchObject({ pieceId: 'abc', startedAt: 123, endedAt: 456 });
  });
});
