// Merkt sich, welche Melodien schon einmal fehlerfrei gespielt wurden.
//
// Bewusst klein gehalten: nur eine Liste von Melodie-IDs im localStorage,
// z. B. ["spaziergang", "kellertreppe"]. Keine Statistik, kein Datum.
// (Die Noten-Statistik in IndexedDB bleibt davon unberührt.)

const KEY = 'perfectPieces';

export function loadPerfectPieces(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
  } catch {
    return new Set(); // kaputter Eintrag → einfach neu anfangen
  }
}

export function savePerfectPieces(ids: Set<string>) {
  localStorage.setItem(KEY, JSON.stringify([...ids]));
}
