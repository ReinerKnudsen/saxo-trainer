# Saxophone Trainer – Prototyp 0.1

Ein lokaler Browser-Prototyp zur Tonhöhenerkennung für B-Tenorsaxophon.

## Voraussetzungen

- Node.js 20.19+ oder 22.12+
- npm
- Browser mit `getUserMedia` und Web Audio API

## Starten

```bash
npm install
npm run dev
```

Vite zeigt die lokale Entwicklungsadresse an. Auf dem iPad muss die App über HTTPS erreichbar sein; `localhost` ist nur auf dem jeweiligen Entwicklungsgerät eine sichere Ausnahme. Für einen Test vom iPad aus daher über einen HTTPS-Deploy oder einen HTTPS-Tunnel aufrufen.

## Was der Prototyp macht

- Liest das Mikrofonsignal lokal im Browser ein.
- Schätzt die Grundfrequenz mit YIN.
- Zeigt den gehörten Konzertton und den dazugehörigen notierten Ton für B-Tenorsaxophon.
- Berücksichtigt die Transposition: notierter Ton = klingender Ton + 14 Halbtöne.
- Überträgt und speichert keine Audiodaten.

## Hinweise zum Test

- In Safari den Mikrofonzugriff erlauben.
- Möglichst in ruhiger Umgebung spielen.
- Einen einzelnen Ton in mittlerer Lage etwa eine Sekunde halten.
- Echo Cancellation, Noise Suppression und Automatic Gain Control werden deaktiviert angefordert, damit die Tonhöhenerkennung möglichst wenig verfälscht wird.

## Bekannte Grenzen von 0.1

Dies ist ein erster technischer Versuch, keine fertige Stimmgerät-App. Raumhall, Nebengeräusche, Obertöne und das eingebaute Mikrofon können zu Fehlmessungen führen. Die angezeigte Erkennungsqualität ist ein Signalmaß des YIN-Verfahrens, keine objektive Bewertung der Spieltechnik. Die Tonhöhenerkennung wird in einer späteren Version robuster gemacht und aus dem UI-Thread ausgelagert.
