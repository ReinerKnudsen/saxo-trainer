Reiner:
Ich habe überlegt, wie eine App wäre, die einen Ton anzeigt und hört, was ich spiele. Wenn beide zusammenpassen, 1 Punkt, wenn nicht 0 Punkte. Nächste Note. Die falschen werden später nochmal vorgelegt. Am Anfang 5 Sekunden Zeit, später schneller. Irgendwann zwei Noten zusammen, dann drei etc.

Chat:
Das ist eine ausgesprochen gute Idee. Und sie trifft ziemlich genau dein eigentliches Problem: **Du siehst eine Note, musst ihren Namen erkennen, den Griff finden und sie spielen.** Genau diese Verbindung könnte eine solche App trainieren.

Ich würde sie sogar lieber auf deine Bedürfnisse zuschneiden als eine allgemeine Saxophonschule wie Tonestro.

## **So würde ich die App aufbauen**

**Noten-Blitz**

Trainingsmodus

SPIELE DIE ANGEZEIGTE NOTE

# **♩**

# **G**

Noch 4,2 Sekunden

# **12**

Richtige Töne

# **3**

Noch unsicher

Schematische Darstellung des Trainingsprinzips

### **Die Lernlogik**

1. **Einzelne Noten:** Eine Note erscheint, du spielst sie. Fünf Sekunden Zeit.
2. **Anpassung:** Richtige Noten kommen seltener, falsche werden später erneut abgefragt.
3. **Steigerung:** Das Zeitfenster wird schrittweise kürzer.
4. **Notenfolgen:** Zwei, drei, vier Noten hintereinander lesen und spielen.
5. **Rhythmus:** Später kommen unterschiedliche Notenwerte hinzu.
6. **Tonarten:** Die Übungen werden um Vorzeichen und Tonleitern erweitert.

Ein wichtiger Punkt: Das System sollte nicht nur 0 oder 1 vergeben. Wenn du beispielsweise den richtigen Ton eine Spur zu hoch oder zu tief spielst, sollte es erkennen, ob das ein Intonationsproblem oder ein falscher Ton war.

### **Eine Besonderheit beim Tenorsaxophon**

Das müssen wir von Anfang an berücksichtigen:

- Die App zeigt Noten für B-Tenorsaxophon.
- Sie erkennt den tatsächlich gespielten Ton über das Mikrofon.
- Sie berücksichtigt die Transposition des Instruments.
- Sie muss mit kleinen Intonationsabweichungen umgehen können.

Das ist technisch gut machbar. Die Erkennung einzelner Töne ist relativ unkompliziert. Bei mehreren gleichzeitig angezeigten Noten müssen wir allerdings unterscheiden: Ein Tenorsaxophon spielt normalerweise nur einen Ton gleichzeitig. Wir könnten dann Intervalle anzeigen, die du nacheinander spielst, oder mehrere Noten als kleine Melodie.

## **Was ich daran besonders gut finde**

Die App könnte genau deine Schwächen trainieren, statt dir immer wieder Dinge beizubringen, die du längst kannst.

Und sie könnte mit der Zeit feststellen:

- F und E sitzen noch nicht sicher.
- G und A erkennst du sofort.
- Bei Vorzeichen brauchst du länger.
- Bestimmte Noten müssen häufiger wiederholt werden.

Das wäre ein wirklich sinnvoller persönlicher Notentrainer.

**Ich würde das als kleines eigenes Softwareprojekt betrachten.** Ein erster Prototyp könnte im Browser laufen, mit Mikrofonzugriff, Notendarstellung, Zeitlimit und Wiederholungslogik. Später könnten wir daraus eine iPad-App machen.

Und parallel dazu erstelle ich dir weiterhin die individuellen Übungsstücke. Die App trainiert die Erkennung, die Stücke trainieren das Musizieren. Das ergänzt sich sehr gut.

Reiner:
Am Anfang nur Ganztöne später dann auch Halbtöne.

Chat:
Das ist eine gute Progression. Ich würde die App tatsächlich nach **Notenwerten und Schwierigkeitsstufen** aufbauen.

Für den Anfang:

1. **Nur ganze Notenabstände** – also keine Halbtonschritte. Beispielsweise C–D–E–G.
2. Zunächst einzelne Töne, die erkannt werden müssen.
3. Danach kurze Folgen aus zwei, drei und mehr Tönen.
4. Erst wenn das sicher klappt, kommen Halbtonschritte hinzu – etwa E–F oder H–C.
5. Später auch Vorzeichen und unterschiedliche Tonarten.

Wichtig wäre, dass die App nicht nur zufällige Töne zeigt, sondern gezielt die schwierigen Übergänge wiederholt. Falsch gespielte Töne tauchen später erneut auf.

Eine kleine Präzisierung: Meinst du mit „ganze Notenabstände“ **Ganztonschritte** (z. B. C–D), also zunächst ausschließlich Tonabstände von zwei Halbtönen? Dann wäre das eine sehr sinnvolle erste Stufe.

Dann steht die erste Lernstufe:

**Stufe 1 – Ganztonschritte**

- Nur Töne mit einem Abstand von zwei Halbtönen.
- Zunächst einzelne Töne erkennen und spielen.
- Danach Folgen aus zwei, drei und schließlich vier Tönen.
- Start mit fünf Sekunden Antwortzeit.
- Bei korrektem Ton gibt es einen Punkt, bei falschem Ton wird er später wiederholt.
- Das Zeitlimit sinkt schrittweise, sobald die Trefferquote stabil ist.

**Stufe 2 – Halbtonschritte**

- E–F und H–C gezielt einführen.
- Danach Ganz- und Halbtonschritte mischen.
- Später kommen Vorzeichen hinzu.

Und ein wichtiger Punkt: Die App sollte nicht einfach nur die Geschwindigkeit erhöhen. Sie sollte erst dann schwieriger werden, wenn du eine Stufe zuverlässig beherrschst.

So trainierst du gleichzeitig Notenlesen, Tonvorstellung und das Umsetzen auf dem Saxophon.

Reiner:
Das sollte die App selber merken. Dafür müssen wir mit der Zeit einen geeigneten Algorithmus finden

Chat:
Genau. Das sollte kein starrer Lehrplan sein, sondern ein **adaptives Lernsystem**. Die App entscheidet anhand deiner tatsächlichen Leistung, wann sie den nächsten Schwierigkeitsgrad freigibt.

Ich würde dafür einen Algorithmus entwickeln, der drei Dinge getrennt bewertet:

1. **Treffsicherheit:** Wie oft wurde der richtige Ton gespielt?
2. **Reaktionszeit:** Wie lange dauert es, bis der Ton korrekt gespielt wird?
3. **Stabilität:** Werden die Ergebnisse besser oder schwanken sie noch stark?

Daraus ergibt sich beispielsweise:

- 95 % Trefferquote bei kurzer Reaktionszeit: Schwierigkeit erhöhen.
- 80 % Trefferquote: Auf diesem Niveau bleiben.
- Unter 70 %: Schwierigkeit reduzieren und problematische Töne häufiger zeigen.

Das ist zunächst nur ein möglicher Ansatz. Später könnten wir einen Algorithmus mit gewichteter Bewertung und _Spaced Repetition_ entwickeln.

**Eine wichtige Architekturentscheidung:** Jeder Ton und jedes Intervall sollte einen eigenen Lernstatus besitzen. Dann erkennt die App beispielsweise, dass E und F noch Schwierigkeiten machen, während C, D und G längst sitzen.

So entsteht mit der Zeit ein persönliches Lernprofil – und die App unterrichtet nicht nach einem vorgegebenen Kalender, sondern nach deinem tatsächlichen Lernfortschritt.

Reiner:
Denkst Du, so eine App kann auch entscheiden, ob die Übergänge sauber sind?

Chat:
Ja. Und das wäre sogar eine ziemlich interessante Funktion, denn damit würde die App nicht nur prüfen, **ob du den richtigen Ton triffst, sondern auch, wie gut du von einem Ton zum nächsten wechselst.**

Technisch ist das machbar. Man müsste dafür das Mikrofonsignal kontinuierlich analysieren.

Ich würde drei Dinge unterscheiden:

### **1. Richtiger Ton**

Die App erkennt, ob der gespielte Ton der erwarteten Note entspricht.

Beispiel: Angezeigt wird E, du spielst E. Punkt.

### **2. Sauberer Übergang**

Die App analysiert den Wechsel zwischen zwei Tönen:

- Wie lange dauert es, bis der neue Ton stabil erklingt?
- Gibt es eine unerwünschte Pause?
- Ist ein falscher Zwischenton hörbar?
- Ist der neue Ton sauber angesprochen?
- Gibt es einen kurzen Tonhöhenrutscher?

### **3. Rhythmische Präzision**

Später könnte die App zusätzlich prüfen:

- Wie gleichmäßig sind die Abstände?
- Werden die Töne im vorgesehenen Rhythmus gespielt?
- Sind die Übergänge zwischen den Noten flüssig?

### **Wie könnte das technisch funktionieren?**

Die App analysiert das Audiosignal beispielsweise mit einer FFT (Fast Fourier Transform) oder einem Verfahren wie YIN zur Tonhöhenerkennung.

Dabei entsteht eine zeitliche Folge erkannter Tonhöhen:

**Beispiel: Übergang C → D**

Schematische Darstellung: Die Tonhöhe wechselt und stabilisiert sich auf dem neuen Ton.

Anhand dieser Kurve kann man erkennen, ob der Übergang sauber erfolgt.

**Eine Einschränkung:** Das Mikrofon hört nicht direkt, was deine Finger machen. Es hört nur das Ergebnis. Ein kleiner Tonhöhenrutscher kann beispielsweise auch durch Ansatz oder Luftführung entstehen und nicht durch einen unsauberen Griffwechsel.

Deshalb würde ich die Bewertung zunächst nicht zu streng gestalten.

Meine Vorstellung wäre, dass die App langfristig zwei getrennte Fähigkeiten trainiert:

- **Noten erkennen und richtig spielen**
- **Technisch sauber und flüssig spielen**

Das wäre dann tatsächlich mehr als ein gewöhnlicher Notenlesetrainer: ein persönlicher Saxophon-Übungspartner.

Reiner:
Geht es alles lokal, oder sollen wir dafür eine LLM einbinden?

Chat:
Ich würde ganz klar sagen: **Wir brauchen dafür kein LLM. Die gesamte Kernfunktion kann lokal auf dem iPad oder im Browser laufen.**

Und das ist sogar die bessere Architektur.

### **Was lokal funktioniert**

| Funktion                  | Technische Umsetzung            |
| ------------------------- | ------------------------------- |
| Noten anzeigen            | Eigene Notendarstellung         |
| Mikrofon aufnehmen        | Web Audio API                   |
| Tonhöhe erkennen          | YIN oder FFT                    |
| Richtigen Ton erkennen    | Frequenzvergleich               |
| Übergänge analysieren     | Zeitliche Audioanalyse          |
| Reaktionszeit messen      | Lokale Zeitmessung              |
| Lernfortschritt speichern | IndexedDB oder lokale Datenbank |
| Schwierigkeit anpassen    | Adaptiver Lernalgorithmus       |

Das alles benötigt weder Internetverbindung noch externe KI.

### **Wo ein LLM helfen könnte**

Ein LLM könnte später zusätzliche Funktionen übernehmen:

- Individuelle Übungsempfehlungen formulieren.
- Lernfortschritte in natürlicher Sprache erklären.
- Übungen anhand erkannter Schwächen zusammenstellen.
- Fragen zur Musiktheorie beantworten.

Aber: Ein LLM ist nicht das richtige Werkzeug, um in Echtzeit zu erkennen, ob du ein E sauber gespielt hast. Dafür sind spezialisierte Signalverarbeitungsalgorithmen wesentlich geeigneter.

### **Meine Architekturvorstellung**

**Saxophone Trainer**

SvelteKit / TypeScript

**Notenmodul**

Notation und Übungen

**Audiomodul**

Tonhöhe und Übergänge

**Lernalgorithmus**

Schwierigkeit und Wiederholung

**Lernprofil**

Lokale Speicherung

**iPad / Browser**

Alles lokal, keine Cloud erforderlich

### **Ein technischer Punkt ist besonders interessant**

Bei einem B-Tenorsaxophon müssen wir die Transposition berücksichtigen. Wenn du ein notiertes C spielst, hört das Mikrofon ein klingendes B♭ (eine große None tiefer).

Das ist aber kein Problem: Wir hinterlegen die Transposition im Instrumentenprofil.

**Mein Vorschlag:** Wir bauen zunächst einen kleinen technischen Prototypen, der über das iPad-Mikrofon einen gespielten Saxophonton erkennt und seine Tonhöhe anzeigt. Wenn das zuverlässig funktioniert, haben wir das technische Fundament für den Rest.

Kein LLM, keine laufenden Kosten, keine Abhängigkeit von einem Server.

Reiner:
Lass uns klein anfangen :)

Genau. Wir bauen erst einmal einen kleinen Prototypen und schauen, ob die wichtigste technische Grundlage funktioniert.

**Version 0.1: Saxophon-Tonerkennung**

Das einzige Ziel:

1. App öffnen.
2. Mikrofon aktivieren.
3. Einen Ton auf dem Saxophon spielen.
4. App erkennt die Tonhöhe.
5. App zeigt den erkannten Notennamen an.

Noch keine Notenblätter, keine Punkte, keine Lernstatistik und kein LLM.

### **Technischer Ansatz**

- SvelteKit und TypeScript
- Web Audio API für den Mikrofonzugriff
- YIN-Algorithmus zur Tonhöhenerkennung
- Lokale Verarbeitung im Browser

Ich würde zunächst mit dem Tenorsaxophon arbeiten und die Anzeige auf **notierte Töne** umstellen. So musst du nicht ständig die klingende Tonhöhe umrechnen.

Eine Frage vor dem Start: **Wollen wir die erste Version direkt als Web-App bauen, die du auf dem iPad in Safari öffnen kannst?** Das wäre mein Favorit.

Sehe ich genauso. Eine Web-App reicht völlig aus. Und wir halten uns damit alle Optionen offen.

Ich würde das Projekt mit **SvelteKit + TypeScript** aufbauen.

Für Version 0.1 definieren wir einen sehr kleinen Umfang:

- Mikrofonzugriff über Safari
- Audioanalyse direkt im Browser
- Erkennung der gespielten Tonhöhe
- Anzeige von Notenname und Frequenz
- Berücksichtigung der B-Tenorsaxophon-Transposition
- Anzeige der Erkennungsqualität

Die Oberfläche könnte zunächst so aussehen:

**Saxophone Trainer**

Prototyp 0.1

Erkannter Ton (notiert)

# **C₅**

## **523,25 Hz**

Beispielanzeige – noch keine Live-Erkennung

Mikrofon

Wartet auf Aktivierung

**Mikrofon aktivieren**

Eine technische Besonderheit: Safari benötigt HTTPS für den Mikrofonzugriff (localhost ist für die Entwicklung ebenfalls erlaubt). Außerdem sollten wir die Audioanalyse später in einen Web Worker auslagern, damit die Oberfläche flüssig bleibt.

**Unser erstes Erfolgskriterium:** Du spielst einen Ton, und die App erkennt zuverlässig, welchen Ton du auf dem Saxophon gespielt hast.

Danach bauen wir weiter. Schritt für Schritt.

Los geht's. Ich baue dir einen lauffähigen ersten Prototypen mit SvelteKit und TypeScript.

Version 0.1 bekommt:

- Mikrofon ein- und ausschalten
- Live-Tonerkennung mit dem YIN-Verfahren
- Anzeige des erkannten Tons und seiner Frequenz
- Umrechnung vom klingenden Ton zum notierten Ton des B-Tenorsaxophons
- Eine einfache Anzeige, wie sicher die Erkennung gerade ist
  Noch keine Lernlogik – wir konzentrieren uns darauf, dass die Tonerkennung zuverlässig funktioniert.

---

# Feature-Wunsch: Übungsstücke, PDF-Ordner und Musik-Backlog

_Erfasst am 2026-12-09 · Fragen geklärt am 2026-12-09 · Status: Phase 1 umgesetzt (Seite `/stuecke`), Rest offen_

## Ausgangslage

Reiner (Anwender): „Ich würde gerne PDF für einfache Übungsstücke in der App haben … Die App würde zuhören und kennzeichnen, welche Noten richtig oder falsch gespielt werden. … Wenn wir einen Backlog von Musik hätten, könnten wir Stücke aussuchen, die mit den sehr guten und guten Noten gut spielbar sind.“

Heute trainiert die App einzelne Noten (Noten-Blitz) und speichert pro Note eine Trefferquote in IndexedDB. Die Statistik-Seite (`/statistik`) stuft jede Note in fünf Stufen ein: sehr gut, gut, mittelmäßig, schlecht, sehr schlecht. Der nächste Schritt ist, vom Einzelton zum **Musizieren** zu kommen.

## Ziel

Die App verbindet Notentraining mit echten Stücken: Ich kann eigene Noten-PDFs öffnen, eingebaute Übungsstücke spielen und bekomme Rückmeldung, welche Töne richtig waren. Und die App schlägt mir Stücke vor, die zu meinem aktuellen Können passen.

## Teil A: Ordner mit Noten-PDFs anzeigen

> **Zurückgestellt** (Entscheidung 2026-12-09): Ordner und PDFs kommen später. Zielgerät ist Safari auf dem iPad.

**User Story A1**
Als Saxophonist möchte ich einen Ordner (auf dem Gerät oder in iCloud Drive) auswählen, damit ich meine Noten-PDFs in der App sehe, ohne sie einzeln hochzuladen.

Akzeptanzkriterien:
- Es gibt einen Knopf „Notenordner wählen“.
- Nach der Auswahl zeigt die App eine Liste aller PDF-Dateien im Ordner (Dateiname, alphabetisch).
- Andere Dateitypen werden ignoriert.
- Ist der Ordner leer oder enthält er keine PDFs, sagt die App das verständlich.

**User Story A2**
Als Saxophonist möchte ich ein PDF aus der Liste antippen und in der App ansehen, damit ich beim Üben nicht zwischen Apps wechseln muss.

Akzeptanzkriterien:
- Das PDF wird in der App angezeigt, auf dem iPad gut lesbar (Querformat und Hochformat).
- Ich kann blättern und zoomen.
- Ein „Zurück zur Liste“ ist jederzeit möglich.

**User Story A3** _(später)_
Als Saxophonist möchte ich, dass sich die App meinen Ordner merkt, damit ich ihn nicht bei jedem Start neu wählen muss.

## Teil B: Eingebaute Übungsstücke mit Zuhören

**User Story B1 – Stufe 1: gleiche Notenwerte**
Als Saxophonist möchte ich einfache, eingebaute Übungsstücke auf meinem Niveau spielen, bei denen alle Noten den gleichen Notenwert haben (z. B. nur Viertel), damit ich das Lesen von Notenfolgen übe, ohne mich um Rhythmus kümmern zu müssen.

Akzeptanzkriterien:
- Die App bringt mindestens 5 kurze Stücke mit (4–8 Takte), selbst komponiert, im Tonumfang C4 bis C6 (notiert), wie im Noten-Blitz.
- Das Stück wird als Notensystem angezeigt (wie im Trainer, nicht als PDF).
- Die App hört zu und wartet: Sie geht Note für Note weiter, sobald ich einen Ton spiele (kein Tempo in Stufe 1).
- Jede Note wird nach dem Spielen markiert: grün = richtig, rot = falsch (optional mit dem tatsächlich gespielten Ton, wie im Trainer).
- Am Ende sehe ich eine Zusammenfassung: x von y Noten richtig, welche Noten danebenlagen.
- Jeder Durchgang eines Stücks wird Note für Note lokal gespeichert (Store `pieceRuns`), verändert aber die Noten-Statistik nicht. (Geändert am 2026-12-13; vorher: Ergebnisse gar nicht speichern. Grund: Problemstellen später erkennen.)

**User Story B1a – Melodie vorspielen**
Als Saxophonist, dem das Hören einer Melodie beim Lesen hilft, möchte ich mir ein Stück vorspielen lassen, bevor ich es selbst spiele.

Akzeptanzkriterien:
- Es gibt einen Knopf „Vorspielen“ pro Stück.
- Die App spielt die Melodie in einem ruhigen Tempo ab, in der **klingenden** Tonhöhe des Tenorsaxophons (notiert minus große None), damit es so klingt, wie ich es spielen werde.
- Die gerade klingende Note wird im Notensystem hervorgehoben.
- Ich kann das Vorspielen jederzeit stoppen.
- Technisch: Web Audio API (z. B. einfacher Sinus- oder weicher Synthesizer-Klang), alles lokal. Ein echter Saxophonklang wäre eine spätere Verbesserung.

**User Story B2 – Stufe 2: verschiedene Notenlängen** _(später)_
Als Saxophonist möchte ich Stücke mit unterschiedlichen Notenwerten (Ganze, Halbe, Viertel, Achtel, Pausen) spielen, damit ich auch Rhythmus übe.

Akzeptanzkriterien (grob):
- Es gibt ein einstellbares Tempo und ein Metronom (optisch und/oder hörbar).
- Die App prüft neben der Tonhöhe auch, ob die Note ungefähr zur richtigen Zeit beginnt und lang genug klingt (mit Toleranz).
- Rückmeldung unterscheidet „falscher Ton“ und „richtiger Ton, falsches Timing“.

**Mögliche weitere Steigerungen:** Tonumfang erweitern, Halbtonschritte und Vorzeichen, Bindebögen, Wiederholungszeichen, saubere Übergänge bewerten (siehe Ideen oben).

## Teil C: Musik-Backlog passend zu meinem Können

**User Story C1**
Als Saxophonist möchte ich eine Sammlung (Backlog) von Stücken haben, damit ich immer etwas Neues zum Üben finde.

**User Story C2**
Als Saxophonist möchte ich die Stücke in zwei Listen sehen, „Sicher“ und „Herausforderung“, damit ich je nach Tagesform passend wähle.

Akzeptanzkriterien:
- Die Stücke im Backlog komponiert Claude; sie liegen in einem eigenen, maschinenlesbaren Format in der App. Die App kennt daher alle Töne jedes Stücks.
- **Sicher:** Jeder Ton des Stücks hat in der Noten-Blitz-Statistik eine Trefferquote **über 80 %**.
- **Herausforderung:** Das Stück enthält Töne unter 80 % (Abgrenzung noch offen, siehe unten).
- Pro Stück sehe ich, welche Töne mir noch fehlen („Übe vorher: F, Fis“).
- Hinweis: 80 % ist eine eigene Schwelle für den Backlog und liegt innerhalb der Stufe „gut“ (65–94 %).

Beispiel: Ein Stück besteht aus G, A, H, C mit 98 %, 92 %, 85 %, 97 % → „Sicher“. Ein anderes enthält zusätzlich F mit 50 % → „Herausforderung“, mit Hinweis „Übe vorher: F“.

## Technische Rahmenbedingungen (kurz)

- **Ordnerauswahl im Browser ist eingeschränkt.** Die bequeme File System Access API (`showDirectoryPicker`) unterstützt Safari nicht (nur Chrome/Edge). In Safari geht `<input type="file" webkitdirectory>` (Ordner wählen) bzw. Mehrfachauswahl von Dateien; iCloud Drive ist darüber über die Dateien-App erreichbar. Vor der Umsetzung auf dem iPad testen, ob die Ordnerauswahl dort zuverlässig funktioniert.
- **Kein dauerhafter Zugriff in Safari.** Die App kann sich den Ordner nicht merken. Lösung für A3: gewählte PDFs als Kopie in IndexedDB oder im Origin Private File System speichern. Nachteil: Änderungen im Original-Ordner werden nicht automatisch übernommen („Neu einlesen“-Knopf).
- **PDF anzeigen:** einfach per `<iframe>`/`<object>` mit Blob-URL, oder mit pdf.js für eigenes Blättern und Zoomen.
- **Zuhören auf PDFs geht nicht.** Aus einem PDF kann die App die Noten nicht zuverlässig auslesen (das wäre Optical Music Recognition). Deshalb: PDFs nur zum Ansehen, Zuhören und Markieren nur bei eingebauten Stücken.
- **Eingebaute Stücke brauchen ein Notenformat.** Vorschlag: eine kleine eigene JSON-/TypeScript-Struktur (Liste aus Note + Notenwert); später ggf. MusicXML oder ABC-Notation importieren. Für den Backlog (C) braucht jedes Stück so eine maschinenlesbare Form, PDFs allein reichen dafür nicht.
- **Urheberrecht:** kein Thema, die Stücke werden selbst komponiert.
- **Vorspielen:** Web Audio API, Wiedergabe in klingender Tonhöhe (B-Transposition beachten).
- Alles läuft weiterhin lokal, ohne Server.

## Phasen

1. **Phase 1 – Eingebaute Stücke, gleiche Notenwerte, mit Vorspielen (B1, B1a).** ✅ Umgesetzt am 2026-12-09: Seite `/stuecke`, 5 Stücke.
2. **Phase 2 – Backlog mit Listen „Sicher“ und „Herausforderung“ (C1, C2).** Braucht mehr komponierte Stücke.
3. **Phase 3 – Verschiedene Notenlängen und Tempo (B2).**
4. **Später – PDF-Ordner (A1–A3).** Zurückgestellt.

## Entscheidungen (2026-12-09)

1. **Herkunft der Stücke:** Claude komponiert sie; Import (MusicXML/ABC) eventuell später.
2. **PDF-Ordner:** zurückgestellt.
3. **Spielbarkeit:** zwei Listen. „Sicher“: alle Töne > 80 % Trefferquote. „Herausforderung“: höchstens zwei Töne unter 80 %, keiner unter 20 %. Stücke mit mehr schwachen Tönen erscheinen in keiner Liste.
4. **Stufe 1:** Die App wartet auf jede Note, kein Tempo.
5. **Statistik:** Ergebnisse aus Stücken zählen nicht in die Statistik. Geändert am 2026-12-13: Jeder Durchgang wird aber Note für Note getrennt davon gespeichert (Store `pieceRuns`), damit später Problemstellen erkannt werden können. Idee dahinter: nach 10 Minuten Einzelnoten etwas Melodie spielen.
6. **Zielgerät:** iPad mit Safari.
7. **Tonumfang:** C4 bis C6 (notiert), wie im Noten-Blitz.
8. **Neu:** Stücke können vorgespielt werden (B1a).

## Änderungen nach erstem Test (2026-12-09)

- **Du bestimmst das Tempo:** Jeder neu gespielte Ton (stabil ab 0,15 s) wird sofort der aktuellen Note zugeordnet, richtig oder falsch, danach ist die nächste dran. Kein Herantasten mehr. Gleicher Ton zweimal: kurz absetzen.
- **Option „Fehler anzeigen“** unter der Melodie: falsch gespielte Note rot (ohne Hals, leicht versetzt) im System, Name darunter; die verfehlte Note der Melodie wird grau.
- **Häkchen** im Auswahlknopf für Melodien, die einmal fehlerfrei gespielt wurden (localStorage `perfectPieces`, bleibt auch nach späteren Fehlern).

## Bekannte Melodien (2026-12-09)

Reiner: „Ja. Aber stell sicher, dass die gemeinfrei sind.“ Eingebaut (nur Melodie, selbst notiert, nach C-/G-Dur transponiert):

| Melodie | Herkunft | Warum gemeinfrei |
| --- | --- | --- |
| Alle meine Entchen | Volkslied, 19. Jh. | Urheber unbekannt, über 100 Jahre alt |
| Hänschen klein | Volksweise, Text Franz Wiedemann | Wiedemann †1882 |
| Hot Cross Buns | Englisches Volkslied, 18. Jh. | Urheber unbekannt |
| Freude, schöner Götterfunken | Beethoven / Schiller | †1827 / †1805 |
| Morgen kommt der Weihnachtsmann | Franz. Volksweise 1761, Text Hoffmann von Fallersleben | †1874 |
| Mary Had a Little Lamb | Amerik. Volksweise, Text Sarah Josepha Hale | †1879 |
| Au clair de la lune | Franz. Volkslied, 18. Jh. | Urheber unbekannt |
| Aura Lee | George R. Poulton, 1861 | †1867 |

Regel: In Deutschland erlischt das Urheberrecht 70 Jahre nach dem Tod des Urhebers (§ 64 UrhG). Vereinfachungen: Achtel und punktierte Viertel wurden durch Viertel ersetzt (Hot Cross Buns, Freude).

Dafür neu: Notenwerte Halbe, punktierte Halbe, Ganze (Anzeige und Vorspielen; bewertet wird weiterhin nur die Tonhöhe).

Eigene Melodien überarbeitet: je 8 Takte, Takt 1–4 „Frage“ (Motiv, Variation, offenes Ende), Takt 5–8 „Antwort“ (Motiv kehrt wieder, Höhepunkt in Takt 6, Auflösung zum Grundton).

## Noch offen

- **Oktavwechsel:** Wechsel zwischen den Oktaven (z. B. Oktavklappe, C5 ↔ D5) sind schwieriger als die Einzeltöne vermuten lassen. Sollen große Sprünge oder Oktavklappen-Wechsel die Einstufung eines Stücks beeinflussen? (Reiner denkt noch darüber nach.)
- ~~**Stück-Ergebnisse später doch speichern?**~~ Entschieden am 2026-12-13: Durchgänge werden Note für Note in `pieceRuns` gespeichert, getrennt von der Noten-Statistik. Auswertung (z. B. häufige Fehlerstellen) folgt in späteren Issues.
- **Wiederholte Töne** (G G G) sind in Phase 1 bewusst nicht enthalten: Die Erkennung kann einen neu angestoßenen Ton noch nicht sicher vom gehaltenen unterscheiden.
