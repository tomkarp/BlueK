# Architektur von BlueK

[English](architecture.md) · **Deutsch**

## Die Architektur in drei Minuten

BlueK führt dein Kotlin-Programm lokal aus. Die Oberfläche läuft im Hauptthread
des Browsers. Für dein Programm startet BlueK einen Web Worker, also einen
eigenen Ausführungsthread. So kannst du auch dann noch auf **Stopp** klicken,
wenn dein Programm gerade in einer Schleife steckt.

### Was wird wann kompiliert?

**Bei der Entwicklung von BlueK** startet `npm run build` den gesamten Build.
Gradle koordiniert den Kotlin-Teil. Der Kotlin/JS-Compiler übersetzt den
Interpreter Kotlite und seine Browseranbindung in JavaScript und bindet die
Standardbibliothek ein. Webpack bündelt das Ergebnis. Die weiteren Schritte
erstellen den Player, die Offline-Version und die Webanwendung mit Svelte.
Alle drei verwenden denselben Interpreter. Er liegt bereits fertig gebaut
im Repository. Für Arbeiten an der Oberfläche genügt nach der Einrichtung
meist `npm run dev`.

**Wenn du auf Kompilieren klickst**, ersetzt BlueK den Worker und lädt dein
Projekt in eine neue Sitzung. Kotlite zerlegt den Kotlin-Code in einen
Syntaxbaum, prüft Namen und Typen und meldet Probleme. Fehler verhindern
die Ausführung. Liegen höchstens Warnungen vor, initialisiert Kotlite die
Eigenschaften auf Dateiebene in Dateireihenfolge. Jetzt kannst du Objekte
erzeugen, Ausdrücke auswerten oder `main` starten. Der Interpreter führt den
Syntaxbaum direkt aus. Dafür braucht der Browser weder Gradle noch eine JVM.

### Wo lebt ein Objekt?

Schreibe `class Counter { var count = 0 }` in die Projektdatei `Counter.kt`.
Gib dann im Codepad jede Zeile einzeln ein.

```kotlin
val a = Counter()
val b = a
b.count = 7
a.count        // 7
```

1. Die Oberfläche schickt jeden Befehl über den `LocalRuntimeClient` an den
   Worker. Dessen `KotliteSession` hält den Interpreter zwischen Befehlen am Leben.
2. Im Arbeitsspeicher des Workers entsteht ein einziges Objekt. Beide Namen
   verweisen darauf. Deshalb siehst du die Änderung über `b` auch beim Lesen über `a`.
3. Der Worker liefert eine Momentaufnahme (Snapshot). Objektbereich und
   Inspektoren zeigen daraus Werte an. Für einen Methodenaufruf sendet die
   Oberfläche eine Objektkennung (Handle) an den Worker zurück. Dort führt
   der Interpreter die Methode am ursprünglichen Objekt aus.

**Was bleibt erhalten?** Entfernst du eine Codepad-Variable aus dem Objektbereich,
bleibt sie in der Sitzung verwendbar. Änderungen am Projektcode machen die
Sitzung ungültig. Stopp oder erneutes Kompilieren verwirft die Objekte.
Ein gespeichertes Projekt enthält Dateien, Medien und Kartenpositionen.
Über [Zustand speichern](testing.md#saved-state) kannst du Objekte später
mithilfe von Testcode wieder aufbauen. Der optionale Server speichert Projekte
und veröffentlichte Kopien. Die Programmausführung bleibt lokal.

### Wie greifen die übrigen Teile ineinander?

- **Editor und Klassendiagramm** nutzen die Sprachanalyse von Kotlite.
  Ein zweiter Worker liefert Vorschläge für unfertigen Code, ohne laufende
  Objekte zu verändern. Das Diagramm nutzt die Metadaten der letzten
  erfolgreichen Kompilierung.
- **Debugger, Tests und BluePlay** verwenden denselben Interpreter. Haltepunkte
  unterbrechen die Ausführung. Tests führen Vorbereitung und Prüfungen in
  Kotlin aus. Bei BluePlay berechnet der Worker die Spielwelt. Die Oberfläche
  zeichnet sie, spielt Töne ab und leitet Eingaben weiter.
- **Projekte und Verteilung** sind von der laufenden Sitzung unabhängig.
  Browserentwürfe dienen der Wiederherstellung. Auf dem Desktop vermittelt
  Tauri den Dateizugriff. Die Offline-Version bringt die benötigten Dateien
  mit. Ein HTML-Export enthält Player und Interpreter. Konten, Freigaben und
  private Fehlermeldungen nutzen optionale Online-Dienste.

## Technische Referenz

Die [englische Fassung](architecture.md#technical-reference) ist für die
Entwicklung maßgeblich. Ergänzende Dokumente und die
[Entwicklungsanleitung](../DEVELOPMENT.md) sind auf Englisch.

## Grundsätze und Schichten

```text
Svelte components ← UI workspace controllers
                              │
                    LocalRuntimeClient
                              │ typed worker commands/replies/events
                    runtimeWorker → RuntimeHost
                              │ KotliteSessionBridge
                    KotliteSession (Kotlin/JS)
                              │
           Kotlite interpreter + BluePlayEngine + BlueKTesting
```

Eine Worker-Generation umfasst eine Sitzung und einen laufenden Interpreter.
Der Worker verwaltet Objekte, Namen, Klassenmetadaten und Ausführungsphase.
Die Oberfläche leitet ihre Ansichten aus dem veröffentlichten `RuntimeSnapshot`
ab. Alle Laufzeitbefehle gehen über den `LocalRuntimeClient`. Module erhalten
gezielt die benötigten Schnittstellen wie `InspectorRuntime` oder
`CodepadClient`. Es gibt keinen allgemeinen Ereignisbus. Grammatik, Signaturen,
Typen und Diagnosen kommen ausschließlich aus Kotlite.

### Hauptthread

| Zuständiger Teil | Aufgabe |
| --- | --- |
| `SvelteApp.svelte` | Instanzen verbinden, Tastenkürzel und Reihenfolge bei Escape verwalten |
| `ProjectWorkspace` | Dateien, Bibliothek, Medien, README, Name, Kartenpositionen, Vorlagen, Import und Speichern |
| `EditorWorkspace` | Fenster, Tabs, Diagnosen und CodeMirror-Registrierungen |
| `ExecutionWorkspace` | Laufzeitclient, Snapshot, Kompilierung, Start, Reset und Codepad |
| `ObjectWorkspace` | Aufrufdialoge, Menüs und Inspektorfenster |
| `TestWorkspace` | Testauswahl, Aufzeichnung, Entwürfe und bestätigte Codeübernahme |
| `BluePlayWorkspace` | Weltfenster, Canvas, Eingabe und Ton |
| `TerminalWorkspace` | Terminalfenster und Ausgabe |
| `WorkspaceUi` | Fokus, Status, Einstellungen und Bereichsgrößen |
| `CloudWorkspace` | Konto, private Projekte, Eigentümer, Revisionen und Anfragen |
| `FeedbackWorkspace` | Berichtsentwurf im Speicher, Diagnosekontext, optionale Anhänge und Empfangsbestätigung |

Die Controller in [workspace](../frontend/src/workspace/) verwalten je
Bereich eine Instanz mit `$state` und `$derived`. Fremde Daten sind schreibgeschützt.
Änderungen laufen über benannte Aktionen des zuständigen Controllers.
Snapshots bleiben `$state.raw`. Daten überqueren die Worker-Grenze ohne
Svelte-Proxys, etwa als einfache Argumentlisten. Beim Verbindungsaufbau
verhindert `untrack`, dass jede Bearbeitung die Verbindung erneuert.
Beim Abbau der App enden auch ihre Abonnements und Effekte. Komponenten
verwalten Darstellung und lokale Interaktion.

### Editor, Diagramm und Terminal

`editorActions.ts` verbindet CodeMirror und Markdown mit Formatierung,
Kommentaren und Vim-Bedienung. `kotlinFormatterClient.ts` nutzt das mitgelieferte
ktfmt-WASM unabhängig von der Sitzung. Die Offline-Version enthält es komprimiert.
`uiActions.ts` und `windowInteraction.ts` koordinieren Fokus, Zeiger und Fenster.

`runtimeMetadata.ts` und `umlModel.ts` ordnen Klassen und geerbte Mitglieder
aus dem Kotlite-Manifest den Projektdateien zu. Bei ungültiger Sitzung bleibt
die letzte erfolgreiche Ansicht desselben Dokuments erhalten. Für noch
unkompilierte Dateien gibt es Dateikarten mit Hinweisen zur Vererbung.
`objectMenuMethods.ts` bestimmt die sichtbaren Methoden.

Karten beginnen eingeklappt. Vorschau und Vollansicht gelten pro Karte und
Dokument. Der Zoom ist eine Browserpräferenz. Er verändert Schrift und
Kartengröße, die gespeicherten Koordinaten und das README-Symbol bleiben gleich.
`ProjectWorkspace` speichert die Positionen eigenständiger Karten unter
`cardPositions` nach Dateinamen. Fehlende Positionen werden beim Laden ergänzt.
Angehängte Tests folgen ihrer Zielkarte und behalten beim Lösen ihre Position.

`diagramLayout.ts` ordnet Karten auf Wunsch anhand ihrer gemessenen Größe an.
Für Verbindungen bewertet es Anschlusspunkte, Richtung, Kollisionen, gemeinsame
Strecken, Kreuzungen, Umwege und Platz für Beschriftungen. Eigenschaftsnamen
stehen möglichst nahe am Ziel. Ein zweiter Durchlauf kann Wege korrigieren.
Bei dichten Diagrammen bleiben Überschneidungen möglich. `diagramExport.ts`
erfasst auch Bereiche außerhalb des sichtbaren Ausschnitts. Bei einer Auswahl
bleiben Verbindungen zwischen ausgewählten Karten geometrisch erhalten.
Vorschau und Export verwenden dasselbe SVG, aus dem auch das PNG entsteht.

`terminalText.ts` interpretiert Steuerzeichen für IDE und Player. Die
Einstellungen zum automatischen Leeren liegen in `WorkspaceUi`.
`ExecutionWorkspace.executeUserCommand` unterscheidet den Auslöser einer
Aktion, da Menü und Codepad beide `eval` verwenden können. Interne Aufrufe,
Inspektion und Simulationsschritte umgehen diese Regel. Siehe
[Terminal](terminal.md#automatic-clearing-in-the-ide).

### Sprache

`SvelteApp` stellt den Sprachkontext für Englisch und Deutsch bereit. Die Wahl
liegt separat im Local Storage. Ohne gespeicherte Wahl gilt die unterstützte
Browsersprache, sonst Englisch. Quelltext, Diagnosen und Programmausgaben
bleiben unverändert. Bei Spielkartenzeichen wechselt nur die eingebettete
Schriftart. IDE und Player teilen die [Sprachkataloge](localization.md).

### Projektformat, Import und Wiederherstellung

`projectFormat.ts` prüft externe JSON-Daten einschließlich Ressourcen,
Karten, Testzuordnungen und Standardtestklasse unabhängig von Oberfläche und
Interpreter. `projectBrowserIO.ts` übernimmt Dateizugriffe, Downloads, Links
und Zwischenablage. `projectTemplates.ts` lädt Vorlagen online per HTTP und
offline aus eingebetteten Kopien. `projectMedia.ts` prüft Formate, Größen,
Dekodierbarkeit und Namen von Bildern und Tönen.

`blueJImport.ts` erkennt Projekte in Ordnern und ZIP-Dateien. Bei mehreren
Projekten entscheidet die Auswahl, ein Abbruch lässt die Sitzung unverändert.
Historische BluePlay-Quellen werden durch die eingebaute Bibliothek ersetzt,
identische Standardmedien bleiben Standardressourcen. `blueJExport.ts` schreibt
Kotlin-Dateien ohne Testklassen, README.TXT und package.bluej mit Positionen
in ein ZIP. BluePlay-Projekte erhalten außerdem die generierte JVM-Bibliothek
und Standardmedien. Eigene Medien am gleichen Pfad haben Vorrang.

`projectDraftStorage.ts` hält im Session Storage nur die Entwurfskennung des
Tabs. Im Local Storage liegt pro Kennung ein Projekt ohne Versionshistorie.
Web Locks verhindern konkurrierende Schreibzugriffe kopierter Tabs. Beim
Neuladen bleibt die Kennung auch ohne Web Locks erhalten. Ein neuer Tab ohne
Kennung übernimmt den jüngsten verwaisten Entwurf nur, wenn kein anderer Tab
einen Entwurf hält. Nur mit Web Locks werden ältere verwaiste Kopien entfernt.
Alte Einzelentwürfe werden migriert.

Import, Download und Kontospeicherung lassen die Browserkopie bestehen.
Vor dem Ersetzen eines belegten Arbeitsbereichs fragt BlueK nach. Ein Vergleich
der normalisierten Projektdaten mit dem letzten expliziten Speicherstand
steuert die Browserwarnung beim Verlassen. Eine automatische Sicherung gilt
dabei nicht als explizites Speichern. Bei vollem oder gesperrtem Speicher
zeigt BlueK den Grund an. Eine geschlossene Warnung erscheint erst bei einem
anderen Grund erneut.

### Desktop und Übergabe

Tauri registriert `.bluek` und leitet Dateipfade an das aktive Fenster.
`desktopFiles.ts` vermittelt Dialoge, Lesen, Schreiben, Fenster und Startdaten.
Ein belegtes Fenster kann ein Projekt ersetzen oder ein weiteres Fenster
öffnen. Dieses erhält die gewählte Vorlage direkt. Alle Wege laden JSON über
`ProjectWorkspace.loadProject`. Bei Änderungen bietet BlueK beim Schließen
eines Fensters und beim Beenden der App Speichern, Verwerfen oder Abbrechen an.
Nach erfolgreichem Speichern oder bestätigtem Schließen entfällt die
Wiederherstellungskopie auf dem Desktop.

Beim Linkimport delegiert `ProjectWorkspace` einen gewünschten Anfangszustand
an `TestWorkspace.loadDefaultFixture`. Die [inf-schule-Übergabe](inf-schule-handoff.md)
übernimmt einmalig Daten per `postMessage` von einem vertrauenswürdigen
Ursprungsfenster. `projectHandoff.ts` prüft die Übergabe und nutzt denselben
Projektladeweg ohne API-Abruf. Verspätete Importe dürfen neuere Änderungen
nicht überschreiben.

### Worker und Schnittstellen

[Der Laufzeitvertrag](../runtime-contract/src/index.ts) definiert Befehle,
Antworten, Metadaten, Snapshots und Projekttypen. `runtimeWorker.ts` lädt
das Interpreterpaket einmal je Worker und übergibt Befehle an `RuntimeHost`.
Webanwendung, Player und Offline-Version unterscheiden sich bei der Bereitstellung
des Pakets. Der Host verwaltet Phasen, Ausführungskennungen, Ausgaben, passive
Inspektion und den BluePlay-Zeitplan. `KotliteSession` verwaltet Quellhistorie,
Interpreter, Namensraum, Handles, Eingaben, Fortsetzungen und Manifest.

Ein eigener Analyse-Worker hinter `projectSourceAnalysis.ts` nutzt den
Kotlite-Parser ohne Projektausführung. Für Editorhilfen erhält er aktuelle
Quellen, Bibliothekswahl und Cursorposition. Kotlite analysiert eine künstlich
ergänzte Zugriffsstelle oder einen Konstruktoraufruf. Antworten gelten nur
für die passende Datei und Quellversion. Unvollständige Dateien behalten ihre
letzte zuverlässige Darstellung, sonst beginnt die Ansicht neutral. Das alte
Feld `kind` entfällt. Wechselt eine Funktionsdatei zu einer einzelnen Klasse,
übernimmt sie nach Möglichkeit deren Namen. Umbenennungen berücksichtigen
aufgelöste Typ- und Konstruktorverweise sowie angehängte Tests. Bei direkten
Codeänderungen erscheint die Rückfrage beim Kompilieren, Fokusverlust oder Schließen.

## Build

`npm run build:kotlite` startet über den Gradle-Wrapper in `jvm/` den Task
`jsBrowserProductionWebpack` für `kotlite-browser`. Kotlin/JS IR übersetzt
die Browseranbindung und den eingebundenen Interpreter aus
`vendor/kotlite-interpreter/` und verknüpft die binäre Kotlite-Standardbibliothek.
Das Skript erzeugt anschließend das BluePlay-API-Manifest. Das eingecheckte
`frontend/public/kotlite/bluek-kotlite-browser.js` und
`frontend/src/bluePlayApi.generated.json` müssen zusammen aktualisiert werden.
Die Hilfe liest das Manifest ohne Programmausführung.

`build:player` erzeugt die HTML-Vorlage, `build:offline` integriert sie in die
Offline-IDE und erstellt das Download-ZIP. Vite baut zuletzt die Webanwendung
in `frontend/dist/`. Tauri nutzt dieselbe Oberfläche. Einzelheiten stehen im
[Build-Ablauf](../DEVELOPMENT.md#build-pipeline).

## Laufzeit

### Generationen und Phasen

Beim Kompilieren beendet der Client den bisherigen Worker, weist ausstehende
Anfragen ab und erzeugt eine neue `generationId` (UUID). Der neue Worker
lädt Projekt, Bibliothek und Ressourcen. Antworten und Ereignisse tragen die
Generation. Zusätzlich schützen Client, Host und Eingabeprotokoll mit eigenen
Kennungen vor verspäteten oder doppelten Antworten. Alte Dialoge und Handles
verlieren ihre Gültigkeit. Auch bei automatischem Kompilieren schließt die
IDE das bisherige Weltfenster.

| Phase | Bedeutung |
| --- | --- |
| `uncompiled` | Keine ausführbare Sitzung |
| `compiling` | Projekt wird geladen und analysiert |
| `ready` | Ein Befehl kann beginnen |
| `running` | Ein Befehl läuft, konkurrierende Ausführung wird abgewiesen |
| `waitingForInput` | Die Ausführung wartet auf eine Zeile oder das Eingabeende |
| `debugPaused` | Der Debugger hält für Inspektion oder Einzelschritte an |
| `faulted` | Interpreter- oder Übertragungsfehler erfordert Kompilieren oder Reset |

Stopp beendet den Worker und führt zu `uncompiled`. Ein gewöhnlicher Reset
kompiliert das zuletzt übergebene Projekt neu. BluePlay-Reset ruft die
gewählte `main` in derselben Sitzung auf. Nach einer fehlgeschlagenen Analyse
bleibt das Projekt unausführbar.

Eine gewöhnliche unbehandelte Ausnahme beendet den Befehl. Die Sitzung kehrt
zu `ready` zurück, bisherige Seiteneffekte bleiben bestehen. Fehler in
`main` oder `act` stoppen zusätzlich den Lauf und zeigen einen roten Stacktrace.
Interne Fehler wie `InterpreterStateException` kann das Programm nicht abfangen.
Gespeicherte Felder lassen sich unter Umständen noch passiv lesen.

### Protokoll und Ausgaben

Befehle umfassen Kompilieren, Auswerten, Objektzugriffe, Namensbindungen,
Inspektion, Eingaben, Debugging, Simulation, Tests und Zustände. Ein
`WorkerReply` kombiniert Ergebnis und Snapshot. Ereignisse melden Start,
Ausgaben, Eingabeanforderungen, Zustandsänderungen und Simulationsbilder.

Ein vollständiger Snapshot enthält Generation, Revision, Phase, Metadaten,
Inspektionsdaten, Referenzen, gültige Kennungen, Fehler, Testdaten und
Simulationszustand. Normale Befehle liefern ihn zum Abschluss. Während einer
Simulation aktualisieren kleinere Ereignisse gezielt einzelne Felder.
Die erste Textausgabe erscheint sofort, weitere folgen gebündelt ungefähr
alle 16 ms sowie vor Eingaben, längeren Wartezeiten und Befehlsende.

### Analyse und Auswertung

`ReplAnalyzer` analysiert die erfolgreiche Quellhistorie samt neuer Eingabe.
Nur die neuen Knoten laufen, zuerst Klassen, dann Funktionen, anschließend
der übrige Code in Quellreihenfolge. Frühere Konstruktoren und Initialisierungen
laufen dadurch kein zweites Mal. Nur erfolgreiche Eingaben erweitern die Historie.

`startLoadProject` prüft die Syntaxbäume aller Dateien vor der Initialisierung.
Die zusammengeführten Quellen behalten Dateipositionen und Grenzen der
einzelnen Einheiten. Bei aktivem BluePlay sind World.kt, Actor.kt, Image.kt
und BluePlayFunctions.kt für die Bibliothek reserviert. Mehrere
`main`-Funktionen erhalten interne Aliase. Im Manifest bleibt ihr öffentlicher
Name sichtbar. Vorwärtsverweise gelten innerhalb der jeweiligen Einheit.
Eine spätere Überladung im Codepad verändert frühere Auflösungen nicht.
Die Bibliothek sieht keine Projektdeklarationen. Siehe
[Vorwärtsverweise](kotlite.md#forward-declarations).

Bibliothekskarten verwenden dieselben Konstruktorinformationen und Dialoge
wie Projektklassen, einschließlich der Überladungen von Image. Während der
Ausführung sind Konstruktoraufrufe gesperrt. Die Karten bieten Hilfe und
öffentliche Konstruktoren. Ihre Quellen sind fest eingebaut.

### Unterbrechungen und Eingaben

Bei einer Eingabe speichert der Interpreter die Fortsetzung und meldet
`inputRequested`. Eine passende Zeile oder das Eingabeende setzt sie fort.
Bei Eingabeende liefern `readLine` und `readlnOrNull` den Wert `null`,
`readln` meldet einen Fehler. Schleifen prüfen ein Zeitbudget von 10 ms und
geben über einen MessageChannel, unter Node über `setImmediate`, die Kontrolle
ab. Start und Fortsetzung erneuern das Budget. Auch bei blockiertem Worker
kann der Hauptthread ihn beenden.

Alle interpretierten Aufrufe verwenden `enterCall` und `leaveCall`. Alle
32 verschachtelten Aufrufe entlastet bei asynchroner Ausführung ein Microtask
den JavaScript-Stack. Die Tiefengrenze liegt bei 1.000. `Thread.sleep` nutzt
einen Timer. Synchrone Sitzungsaufrufe erlauben keine Unterbrechung.
Rückrufe der binären Standardbibliothek benötigen nach einer Unterbrechung
eine Wiederholung. Wo diese unsicher wäre, muss die Funktion den Versuch vorab
abweisen. Siehe [Unterbrechungen und native Rückrufe](kotlite.md#suspension-and-native-callbacks).

## Objekte, Namen und Handles

- **Identität** ergibt sich aus der Wurzel der `ClassInstance` und dem Vergleich
  mit `===`. Eine benutzerdefinierte `equals`-Methode spielt dabei keine Rolle.
- **Namensbindung** verbindet ein stabiles Kotlite-Symbol mit seiner Herkunft
  (`interactive` oder `persistent`) und der Sichtbarkeit `onBench`. Den Wert
  liefert der Interpreter. Eine neue Zuweisung an eine `var` aktualisiert die Ansicht.
- **Handle** bezeichnet eine interne Kennung mit einer synthetischen typisierten
  Deklaration. Die Sitzung trägt den Wert direkt in die Symboltabelle ein.
  So kann ein Aufruf dieselbe Instanz wiederverwenden.

Projekt- und Codepad-Deklarationen gelten für die Sitzung als persistent.
Namen aus dem Konstruktordialog oder neue Namen aus Get sind interaktiv.
`bind` mit demselben Namen und derselben Instanz blendet die Ansicht wieder ein.
Ein anderer Wert führt zum Konflikt. `remove` gibt interaktive Namen frei und
blendet persistente Bindungen aus. Veraltete Anfragen werden abgewiesen.

Beim Freigeben vermerkt die Sitzung die Stelle in der Quellhistorie.
Alte Verwendungen behalten beim Analysieren ihr Symbol. Erst danach entfällt
es aus dem Gültigkeitsbereich. Eine neue Deklaration erhält ein neues Symbol.

### Erreichbarkeit

Unbenannte Ergebnisse erhalten zunächst vorläufige Handles. Sobald ein Objekt
über den Namensraum erreichbar ist, hält sein Handle es nicht länger selbst
erreichbar. Nach Befehlen prüft die Sitzung die Verweise erneut. Ungültige
Handles schließen Inspektoren und deaktivieren alte Get-Aktionen. Ein später
erneut geliefertes Ergebnis kann ein neues Handle erhalten.

`reachableRuntimeValues` verfolgt gespeicherte Felder, Vererbung, von Lambdas
festgehaltene Variablen, Collections, Maps, Paare und explizite Verweise
nativer Objekte. Identitätsvergleiche verhindern Zyklen. Getter, benutzerdefinierte
Gleichheit und verzögerte Iteratoren werden dabei nie ausgeführt. Wrapper
melden Referenzen über `retainedRuntimeValues`, BluePlay meldet Akteure über
`hostRetained`. Wann der Speicher frei wird, entscheidet die JavaScript-Laufzeit.

## Inspektor und Debugger

Fenster verwalten Kennungen und Geometrie. Werte und Fehler stammen aus dem
Snapshot. Passive Inspektion liest auch geerbte Felder direkt über
`readBackingPropertyByDeclaredName`. Sie ruft weder Getter noch `toString`
auf und begrenzt Vorschauen von Sammlungen.

Beim Öffnen oder Aktualisieren fordert die Oberfläche dagegen über `inspectGet`
die Ausführung der Getter und die Kotlin-Formatierung an. Dadurch können
Seiteneffekte entstehen. Gewöhnliche Fehler erscheinen einzeln am betroffenen
Feld. Die übrigen Eigenschaften werden weiter ausgewertet. Gleichzeitige
Anfragen werden gebündelt, beim Schließen oder Kompilieren verworfen.
Automatische Inspektionen gelangen nicht ins Testprotokoll.

Die Laufzeit hält gelesenen Wert und formatierten Text zusammen. Der Pfeil
öffnet den Wert ohne erneuten Getter- oder Formatierungsaufruf. Auch bei
fehlgeschlagenem `toString` bleibt ein gelesener Wert zugänglich. Bei `null`,
fehlender Initialisierung oder Getterfehler ist der Pfeil deaktiviert.
Erst die Navigation erzeugt Handles. Eine Standarddarstellung erkennt die
Laufzeit anhand von Metadaten. Eigene Textdarstellungen bleiben erhalten.
Skalare Werte zeigen Wert und Typ. Zeichenketten behalten ihre Begrenzungszeichen.

Der Stift öffnet die Bearbeitung über den typisierten Befehl `set`. Bei
Objekten und Sammlungen beginnt die Eingabe leer. Ein Klick im Objektbereich
fügt den Namen ein. Änderungen aktualisieren alle offenen Inspektoren.
Während einer Simulation gilt der letzte abgeschlossene Schritt.

Haltepunkte und Pause unterbrechen das Programm vor einer unterstützten
Anweisung. Der Debugger zeigt lokale Variablen und Werte auf Dateiebene getrennt,
auch wenn sie gleich heißen. Das aktuelle Empfängerobjekt bleibt über ein
Handle erreichbar. `ObjectWorkspace` aktualisiert die integrierte Ansicht
und offene Inspektoren einmal je Pause und fasst gleiche Handles zusammen.
Die aktive Ansicht führt Getter über die angehaltene Coroutine aus.
Im Debugger sind Eigenschaften schreibgeschützt. Verweise öffnen normale
Inspektoren. Ausführungs- und Pausenkennung schützen vor veralteten Befehlen.

Editoren, Inspektoren, Terminal und Welt teilen die Fensterreihenfolge.
Eine Debuggerpause holt den Editor nach vorn. Die nächste geänderte Zeichnung
oder `World.show()` aktiviert wieder die Welt.

## Codepad und Programmeinstieg

`codepadFlow.ts` kompiliert bei Bedarf und verwirft veraltete Ergebnisse.
Vor dem Auswerten registriert `ExecutionWorkspace` die Haltepunkte im neuen
Worker. Jedes Ergebnis außer Unit kann ein Handle erhalten, auch ein primitiver
Wert. Get verwendet `bind`. Bei einem direkten Variablenzugriff schlägt der
Dialog den Namen aus dem analysierten Syntaxbaum und dem Namensraum vor,
sonst einen vom Typ abgeleiteten Namen.

Der Verlauf eingegebener Befehle bleibt für die Lebensdauer der App über
Quelländerungen, Kompilierung und Reset hinweg abrufbar. Die angezeigten
Ergebnisse und Handles gehören zur Sitzung. Explizites Löschen leert beide
Listen und setzt die Navigation zurück.

`mainEntries.ts` erkennt `main()` und `main(args: Array<String>)` über Metadaten.
Das Argumentarray ist leer. Start, Reset und Export wählen einen eindeutigen
Einstieg direkt und fragen bei mehreren Kandidaten jedes Mal nach. Der Host
prüft die gewählte Datei. Ein direkter Codepad-Aufruf verwendet die
Namensbindung der Sitzung.

## BluePlay und Tests

Die versionierte [BluePlay-Bibliothek](blueplay-internals.md) stellt World,
Actor und Image als interpretierte Klassen vor dem Projektcode bereit.
`BluePlayEngine` verwaltet Welt, Akteure, Bilder, Kollisionen und Eingaben.
`BluePlayDrawing` übernimmt Pixeloperationen. Nur `RuntimeHost` plant Schritte.
Zuerst läuft `act` der Welt, danach `act` der noch vorhandenen Akteure.
Die vergangene Rechenzeit geht in die Wartezeit bis zum nächsten Schritt ein.
Die Oberfläche zeichnet die übertragenen Bilder und leitet Eingaben weiter.
Am Ende eines Laufs folgt wieder ein vollständiger Snapshot.

`BlueKTesting` findet Tests anhand geparster Annotationen. Vorbereitung,
Tests und Abschluss laufen über den Interpreter. Das Protokoll expliziter
Aktionen liefert die Grundlage für generierten Kotlin-Code. Beim Laden eines
Zustands kompiliert BlueK neu, erzeugt die Testinstanz, führt die Vorbereitung
aus und bindet gespeicherte Eigenschaften im Objektbereich. Gemeinsam genutzte
Referenzen entstehen dabei erneut. `TestWorkspace` verwaltet Auswahl und
Vorschau. `ProjectWorkspace` übernimmt bestätigten Code nur für die passende
Dateiversion. Siehe [Testimplementierung](testing-internals.md).

## Export, Offline-Betrieb und Online-Dienste

`programExport.ts` prüft das Format `bluek-program` in Version 1 mit
Einstiegsdatei, BlueK-Adresse, Projekt und optionalen Einstellungen für
Download, Öffnen, Projektnamen, Autostart, Steuerung und Geschwindigkeit.
BluePlay darf die Steuerung nur bei Autostart ausblenden. Der Export schützt
eingebettetes JSON und Skripte vor unbeabsichtigter HTML-Auswertung.
Die IDE prüft nach asynchronen Schritten, ob die Generation noch aktuell ist.

`entry.ts` lädt entweder IDE oder Player. `playerBootstrap.ts` prüft die Daten
und startet denselben Player für veröffentlichte Links und HTML-Dateien.
Online läuft ein Modul-Worker, in der HTML-Datei ein eingebetteter Blob-Worker.
Beide verwenden denselben Client und legen keine Browserentwürfe an.
Konsolenprogramme starten sofort, ein Neustart kompiliert neu. BluePlay ruft
beim Öffnen `main` auf und startet die Simulation gemäß Autostart. Reset
beachtet diese Einstellung ebenfalls.

Die Offline-IDE enthält Oberfläche, Interpreter, Formatierer, Ressourcen und
Player-Vorlage. Konto und Veröffentlichung sind ausgeblendet. JSON-, BlueJ-
und HTML-Export bleiben verfügbar. Ein lokaler Player verweist zum Öffnen
auf die Startseite und erklärt den JSON-Import. Ein veröffentlichter Player
verwendet dafür die vorhandene öffentliche Kennung.

### Freigaben, Konten und Server

`shareRoutes.ts` erkennt Projektlinks mit `?p=` und Programmlinks mit `?run=`
sowie die Pfade `/bluek/` und `/run/`. Die Daten liegen unter der Kennung auf
dem Server. Alte Inhaltslinks mit `#bluek` oder `#run` funktionieren nur in
speziell konfigurierten Browsertests. Der frühere Pfad `/load/` ist deaktiviert.
Vor dem Abruf stellt die IDE den Tab-Entwurf wieder her. Bei Fehlern bleibt er
erhalten. Verspätete Antworten dürfen keine neueren Änderungen ersetzen.

Speichern verwaltet private Projekte und Dateiformate. Teilen erzeugt
öffentliche Kopien. `ProgramExportOptions` stellt dieselben Optionen für
HTML und veröffentlichte Programme bereit. `CloudWorkspace` prüft beim Start
die Kontositzung und verwaltet Projektmetadaten, Revisionen und Anfragestatus.
`CloudDialog` behandelt Anmeldung und Kontoeinstellungen. Nach der Anmeldung
kehrt die Oberfläche ohne automatisches Speichern zum Ausgangsdialog zurück.
`CloudProjectPanel` bietet die Projektaktionen in Öffnen und Speichern an.
`apiClient.ts` begrenzt Anfragen und Größen und übersetzt Dienstfehler.
`shareApi.ts` ergänzt Veröffentlichung und Linkfehler.

GitHub Pages liefert die Webanwendung unter `bluek.online`. Die separate
Node-API unter `api.bluek.online` nutzt SQLite. Die Beta-Version hat eigene
Hosts und eine eigene Datenbank. Die IDE kann bei ausgefallener API starten
und Programme ausführen. Der Server prüft Berechtigungen und Sitzungen.
Projekte sind auf 1 MiB, Konten auf 5 MiB beschränkt. Öffentliche Kopien
bleiben unverändert und laufen anonym nach 7, mit regulärem Konto nach 30
und mit vertrauenswürdigem Konto nach 365 Tagen ab. Nur vertrauenswürdige
Konten dürfen eigene Medien veröffentlichen. Kennungen bleiben reserviert.

Ein separates Administrationsfenster verwaltet Konten und Veröffentlichungen.
Es zeigt keine privaten Projektinhalte. Der Server prüft jede Aktion.
Administratoren können Passwörter für Konten ohne Administratorrolle setzen,
wodurch deren Sitzungen enden. Nur die lokale Kommandozeile vergibt
Administratorrollen. Details zu [Speicherung](server-storage.md) und
[Betrieb](deployment.md) stehen in den jeweiligen Referenzen.

### Privates Feedback

`FeedbackWorkspace` übernimmt Projekt- und Diagnoseinformationen über
begrenzte Schnittstellen. Erst nach Prüfung durch den Nutzer wird der Bericht
mit den gewählten Anhängen versandt. Der Node-Dienst übermittelt ihn an das
private Feedback-Repository. GitHub-Zugangsdaten bleiben ausschließlich auf
dem Server. Siehe [Feedback](feedback.md).

## Weiterführende Verträge und offene Arbeiten

Die Referenzen zu [Generics und Inline-Aufrufen](kotlite-generics.md),
[Interpretergrenzen](kotlite.md#remaining-technical-debt) und
[Regressionstests](regression-checklist.md) dokumentieren Details und Nachweise.
Offen sind unter anderem eine vollständig inkrementelle Analyse, lexikalische
Elternbereiche bei Aufrufen, umfassendere klassenübergreifende Typinferenz
und weitere Prüfungen generischer Obertypen.
