// Dauerhafte Speicherung der gespielten Noten im Browser (IndexedDB).
//
// Warum IndexedDB und nicht localStorage?
// localStorage kann nur Texte unter einem Schlüssel ablegen. Für eine wachsende Liste
// müssten wir bei jedem Versuch die ganze Liste lesen, parsen, ergänzen und zurückschreiben.
// IndexedDB ist eine kleine Datenbank im Browser: Wir hängen einfach einen Datensatz an.
// Alles bleibt lokal auf dem Gerät, kein Server.
//
// Zwei Stores: `attempts` (Noten-Blitz, Grundlage der Statistik) und `pieceRuns` (Melodie-Durchgänge,
// Note für Note). Getrennt, weil Melodien nicht in die Noten-Statistik zählen sollen.
// Hinweis: Ist die App in einem zweiten Tab noch mit der alten Version offen, wartet das Upgrade.
//
// Die IndexedDB-API ist noch callback-basiert (onsuccess/onerror). Wir verpacken jeden
// Zugriff in ein Promise, damit der Rest der App bequem mit `await` arbeiten kann.

import type { PieceRun } from '$lib/pieces/piece-run';

const DB_NAME = 'saxophone-trainer';
const DB_VERSION = 2;
const ATTEMPTS = 'attempts';
/** Store für Melodie-Durchgänge (neu in Version 2). */
const PIECE_RUNS = 'pieceRuns';

/** Ein einzelner Versuch: Note gezeigt → getroffen oder nicht. */
export type Attempt = {
  /** Notierte MIDI-Nummer der Zielnote, z. B. 67 = G4. */
  midi: number;
  hit: boolean;
  reactionMs: number | null;
  /** Zeitpunkt als Unix-Millisekunden (Date.now()). */
  playedAt: number;
};

let dbPromise: Promise<IDBDatabase> | null = null;

/** Öffnet die Datenbank einmal und merkt sich die Verbindung. */
function openDb(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    // Läuft nur beim ersten Öffnen (oder wenn DB_VERSION steigt): Tabellen anlegen.
    request.onupgradeneeded = () => {
      // Nur anlegen, was fehlt: Bei einer bestehenden Version-1-Datenbank bleibt `attempts` unberührt.
      const db = request.result;
      if (!db.objectStoreNames.contains(ATTEMPTS)) db.createObjectStore(ATTEMPTS, { autoIncrement: true });
      if (!db.objectStoreNames.contains(PIECE_RUNS)) db.createObjectStore(PIECE_RUNS, { autoIncrement: true });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

export async function saveAttempt(attempt: Attempt): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(ATTEMPTS, 'readwrite');
    tx.objectStore(ATTEMPTS).add(attempt);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function savePieceRun(run: PieceRun): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PIECE_RUNS, 'readwrite');
    tx.objectStore(PIECE_RUNS).add(run);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadAttempts(): Promise<Attempt[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(ATTEMPTS).objectStore(ATTEMPTS).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// ---------------------------------------------------------------------------
// Sicherung als JSON-Datei
// ---------------------------------------------------------------------------
// Der Browser kann den IndexedDB-Speicher löschen (Safari z. B. nach Wochen ohne Besuch).
// Deshalb gibt es eine Sicherung zum Herunterladen und wieder Einlesen.
//
// Aufbau der Datei:
//   { "format": "saxophone-trainer-attempts", "version": 1, "exportedAt": "2026-…", "attempts": [ … ] }
// Das `format`-Feld erkennt beim Import, ob überhaupt die richtige Datei gewählt wurde.

const BACKUP_FORMAT = 'saxophone-trainer-attempts';
const BACKUP_VERSION = 1;

type Backup = {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  attempts: Attempt[];
};

/** Alle Versuche als JSON-Text, schön eingerückt, damit man die Datei auch lesen kann. */
export async function exportAttemptsJson(): Promise<string> {
  const backup: Backup = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    attempts: await loadAttempts()
  };
  return JSON.stringify(backup, null, 2);
}

/** Prüft, ob ein unbekanntes Objekt wie ein Attempt aussieht (Daten aus einer Datei sind nie sicher). */
function isAttempt(value: unknown): value is Attempt {
  const a = value as Attempt;
  return (
    typeof a === 'object' && a !== null &&
    Number.isInteger(a.midi) &&
    typeof a.hit === 'boolean' &&
    (a.reactionMs === null || typeof a.reactionMs === 'number') &&
    typeof a.playedAt === 'number'
  );
}

/**
 * Liest eine Sicherung ein und ergänzt nur Versuche, die noch nicht gespeichert sind.
 * Beispiel: Du importierst dieselbe Datei zweimal → beim zweiten Mal kommt 0 dazu.
 * Ein Versuch gilt als "derselbe", wenn Zeitpunkt und Note übereinstimmen.
 * Gibt die Anzahl der neu hinzugefügten Versuche zurück.
 */
export async function importAttemptsJson(json: string): Promise<number> {
  let backup: Partial<Backup>;
  try {
    backup = JSON.parse(json);
  } catch {
    throw new Error('Die Datei ist kein gültiges JSON.');
  }
  if (backup.format !== BACKUP_FORMAT || !Array.isArray(backup.attempts)) {
    throw new Error('Das ist keine Sicherung des Saxophone Trainers.');
  }
  const incoming = backup.attempts.filter(isAttempt);

  const keyOf = (a: Attempt) => `${a.playedAt}-${a.midi}`;
  const existing = new Set((await loadAttempts()).map(keyOf));
  const fresh = incoming.filter((a) => !existing.has(keyOf(a)));
  if (fresh.length === 0) return 0;

  // Alle neuen Versuche in EINER Transaktion: entweder alle oder keiner.
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(ATTEMPTS, 'readwrite');
    const store = tx.objectStore(ATTEMPTS);
    for (const { midi, hit, reactionMs, playedAt } of fresh) store.add({ midi, hit, reactionMs, playedAt });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  return fresh.length;
}
