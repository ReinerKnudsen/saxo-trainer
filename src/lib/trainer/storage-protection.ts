// Schutz der Übungsdaten vor dem Löschen durch den Browser.
//
// Warum: Safari löscht Website-Daten, wenn man die Seite etwa 7 Tage nicht öffnet
// (ITP). Eine Web-App auf dem Home-Bildschirm ist davon ausgenommen, hat aber einen
// EIGENEN Speicher, getrennt von Safari. Darum fragen wir dauerhaften Speicher an
// und erinnern regelmäßig an die JSON-Sicherung.

const KEY = 'lastBackupAt';

/** Mindestabstand zwischen zwei Sicherungen, bevor die App daran erinnert (7 Tage). */
export const BACKUP_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;

/** Ist eine Sicherung fällig? Ohne Datum, bei ungültigem oder zukünftigem Datum: ja. */
export function isBackupDue(lastBackupAt: number | null, now: number): boolean {
  if (lastBackupAt === null || !Number.isFinite(lastBackupAt) || !Number.isFinite(now)) return true;
  if (lastBackupAt > now) return true;
  return now - lastBackupAt > BACKUP_INTERVAL_MS;
}

export function loadLastBackupAt(): number | null {
  try {
    const value = Number(localStorage.getItem(KEY));
    return localStorage.getItem(KEY) !== null && Number.isFinite(value) ? value : null;
  } catch {
    return null; // kaputter Eintrag oder kein localStorage
  }
}

export function saveLastBackupAt(at: number) {
  try {
    localStorage.setItem(KEY, String(at));
  } catch {
    // Speichern nicht möglich → der Hinweis erscheint eben wieder
  }
}

/** Ist der Speicher als dauerhaft markiert? Fehlende API oder Fehler → false. */
export async function isStoragePersisted(): Promise<boolean> {
  try {
    return (await navigator.storage?.persisted?.()) === true;
  } catch {
    return false;
  }
}

/** Bittet den Browser einmal um dauerhaften Speicher. Schlägt still fehl. */
export async function requestPersistentStorage(): Promise<void> {
  try {
    if (typeof navigator.storage?.persist !== 'function') return;
    if (await isStoragePersisted()) return;
    await navigator.storage.persist();
  } catch {
    // ohne Meldung weiterlaufen
  }
}
