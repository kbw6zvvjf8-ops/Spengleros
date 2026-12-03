# SpenglerOS: erster App-Check

Grundlage: GitHub-Hauptzweig, Stand `0bf2761`. Geprüft wurde die statische App aus `index.html`. Der separate Sites-Entwurf gehört nicht zu diesem Repository.

## In dieser Version korrigiert

- **Datensicherung:** Rechnungen, Betrieb und Datensicherung sind vom Startbildschirm erreichbar. Vor einem Import werden Struktur und Datentypen geprüft, anschließend wird um Bestätigung gebeten. Ist die lokal gespeicherte Kopie defekt oder der Speicher voll, werden die bisherigen Daten nicht durch leere Daten ersetzt. Ein defekter Rohbestand kann exportiert werden.
- **Rapport und Rechnung:** Keine Musterpreise oder Materialpositionen auf neuen Rechnungen; Auftrag ausdrücklich auswählen. Negative und wichtige unvollständige Angaben werden abgewiesen. Rechnungspositionen werden auf Cent gerundet, bereits vergebene Rechnungsnummern nicht erneut verwendet. Neue Rechnungen speichern Kunden- und Firmendaten samt Zahlungsziel, statt sie nachträglich aus den Stammdaten zu übernehmen.
- **Baustelle:** Positives Aufmaß und plausiblen Abzug verlangen. Fotos gesammelt speichern, damit ein Speicherfehler keinen halb gespeicherten Stapel erzeugt. Unterseiten funktionieren auch bei Auftragsnamen mit Apostroph.
- **Werkzeuge und Mobilansicht:** Dachrinnenrechner als bloße Aufteilung der Fläche gekennzeichnet. Versehentlich in der Oberfläche ausgegebener React-Entwurf entfernt; er bleibt in der Git-Historie.

Bestehende Rechnungen ohne gespeicherten Kunden-/Firmenstand verwenden aus Kompatibilitätsgründen weiter die vorhandenen Stammdaten. Frühere Adressen lassen sich daraus nicht rekonstruieren. Bestehende Belege vor Einsatz separat prüfen.

## Nächste Prioritäten

1. **Aufmaß für echte Baustellen:** Im erweiterten Entwurf umgesetzt. Teilflächen und Ausschnitte werden je Auftrag gespeichert. Nettofläche und Materialbedarf bleiben getrennt. Gaubentest: 5,25 m² Fläche minus 0,75 m² Fenster = 4,50 m² netto; bei 10 % Verschnitt 4,95 m² geschätzter Bedarf.
2. **Dauerhafte Datenhaltung:** sichere Synchronisierung, Anmeldung und Fotoablage statt Browserlimit. Bis dahin mit möglichst wenigen Fotos und regelmäßigen Sicherungen arbeiten; keine parallele Geräte- oder Teamarbeit einplanen.
3. **Rechnungsworkflow fachlich erweitern:** Die Trennung von Rapport und Rechnung ist umgesetzt. Die aktuelle Rechnung bleibt ein Prototyp mit festem 19-%-Satz; Druck im Browser geprüft, der vollständige produktive Rechnungsprozess nicht.
4. **Platzhalter:** Spracheingabe ist eine Textsimulation; Lieferantenbelege werden nicht ausgelesen. Fachwissen ist eine Stichwortliste, keine vollständige Regelwerksdatenbank. Personal, Lager und Lieferanten sind in dieser veröffentlichten Codebasis nicht als nutzbare Module vorhanden.

## Testumfang

Chromium mit Mobil- und Desktop-Ansicht: Start und Navigation, Kunden, zwei Aufträge, Suche, Aufmaß mit Abzugsgrenze, Checkliste, Foto, Rechnung und Status, Firmendaten, Backup-Export, gültiger und abgelehnter Import, Wiederherstellung sowie voller Speicher. Alle vier Werkzeugansichten aufgerufen und mit Beispielen geprüft. Kein echtes iPhone, keine Produktivdaten und keine Veröffentlichung.

## Zweite Überarbeitung der Arbeitsabläufe

- **Start und Aufträge:** offene Arbeiten nach Priorität, Zähler für Entwürfe und offene Rechnungen, Suche nach Kunde/Adresse und Statusfilter. Kunden und Aufträge mit abhängigen Datensätzen sind vor versehentlichem Löschen geschützt.
- **Rapport und Abrechnung:** Entwürfe beanspruchen keine Rechnungsnummer, lassen sich wieder öffnen und werden erst nach ausdrücklicher Bestätigung abgerechnet. Offene und bezahlte Rechnungen sind filterbar. Druckansicht zeigt nur die aktuell geöffnete Rechnung.
- **Material und Fotos:** Wiederverwendbare Materialvorlagen mit Preis und Einheit; kein Lagerbestand. Größere Fotos werden soweit möglich im Browser verkleinert und können einzeln entfernt werden.
- **Datensicherung:** Bestätigung zeigt den Inhalt der Sicherung. Ein veralteter Tab kann neuere Daten nicht über den normalen Speichervorgang überschreiben. Es gibt weiterhin keine Cloud-Synchronisierung.
- **Rechner:** Unsinnige Eingaben werden abgefangen, Zahlen deutsch formatiert; Entwässerungsverteilung und Stehfalz-Näherung nicht als Ausführungsbemessung ausgeben.

Browserregression auf Mobil- und Desktop-Ansicht mit Testdaten. Kein Test auf einem echten iPhone. Nicht Bestandteil dieses Entwurfs: Anmeldung, Mehrgerätebetrieb, vollständige Personalverwaltung, Belegerkennung oder produktive Buchhaltung.

## Lagerverwaltung

- Artikel mit Name, Einheit, optionaler Artikelnummer, Mindest- und Anfangsbestand. Bestand aus chronologischen Ein- und Ausgängen, keine Negativbestände. Dezimalmengen werden intern exakt in Tausendsteln geführt.
- Artikel lassen sich suchen und nach Nachbestellbedarf filtern. Buchungen können einer Baustelle zugeordnet werden und stehen im Verlauf sowie im jeweiligen Auftrag. Fehler korrigiert man mit einer Gegenbuchung; historische Einträge bleiben stehen.
- Exporte enthalten Artikel und Bewegungen, alte Backups öffnen mit leerem Lager, fehlerhafte Bewegungsfolgen werden beim Import abgewiesen.
- Bestand ist weiterhin browserlokal. Keine automatische Abbuchung bei Rapport oder Rechnung und keine Bestellungen beim Lieferanten.

## Anthrazit-Design und Baustellenzeiten

- Anthrazitfarbene Flächen, orangefarbene Akzente und einheitliche Linien-Icons. Kompakter Schnellzugriff auf dem Handy, sichtbare Tastatur-Fokusmarkierung und helle Rechnungsdruckansicht.
- Mitarbeiter mit Rolle und optionaler Wochen-Sollzeit. Zeiten minutengenau pro Tag und Baustelle buchen, korrigieren und in der Wochenübersicht filtern. Die letzte Arbeitszeit steht auch in der Baustellenmappe.
- Getestet in Chromium auf Mobil- und Desktop-Ansicht: 7 Std. 45 Min. erfassen, auf 7 Std. 30 Min. korrigieren, Überbuchung eines Tages abweisen, Daten nach Neuladen behalten. Alte Sicherungen öffnen ohne Zeiteinträge; neue nehmen die Zeitdaten mit.
- Keine Cloud-Synchronisierung, kein Lohnkonto und keine automatische Abrechnung.

## Von der Zeiterfassung zur Rechnung

- Offene Zeiteinträge pro Baustelle sind im Rapport einzeln oder gesammelt auswählbar. Der Entwurf merkt die Auswahl; abgerechnet wird nach Prüfung mit einem gemeinsamen Netto-Stundensatz. Die Rechnung zeigt die Dauer und den Satz, aber keine Personennamen oder internen Zeitnotizen.
- Abgerechnete Zeiteinträge sind in der Wochenübersicht mit Rechnungsnummer gekennzeichnet und gegen Bearbeitung oder doppelte Übernahme gesperrt. Entwürfe mit nicht mehr verfügbaren Zeiten werden vor dem Abrechnen beanstandet.
- Die gewählte Woche kann mit oder ohne Personenfilter als UTF-8-CSV exportiert werden. CSV bleibt beim Nutzer, keine Lohnabrechnung und kein DATEV-Format.
- Browser-Test: 7 Std. 30 Min. zu 72 € netto pro Stunde ergeben 540 € netto; ein zweiter Entwurf mit denselben Zeiten wurde gesperrt. Manueller Rapport, Backup-Kompatibilität und CSV-Ausgabe mitgeprüft.

## Optionaler Cloud-Abgleich

- Manuelles Speichern/Laden pro Konto. Der Browser muss die aktuelle Cloud-Version zuvor geladen haben. Die Datenbank prüft die Versionsnummer erneut beim Schreiben und weist konkurrierende Schreibvorgänge ab. Ersatz eines bestehenden lokalen Stands erst nach angestoßenem JSON-Download und ausdrücklicher Bestätigung.
- Konten sind in der Datenbank getrennt. Nur ein öffentlicher Projektschlüssel wird im Browser verwendet; kein Server-Schlüssel und keine dauerhafte Anmeldung im lokalen Speicher.
- Getestet: zwei simulierte Geräte im Browser, beschädigter Snapshot, Download vor Ersatz, konkurrierende Cloud-Änderung, Sperre für veralteten Stand und normaler lokaler App-Ablauf weiter funktionsfähig. SQL-Migration lokal mit PostgreSQL/PGlite einschließlich Rollen, Kontentrennung und Versionskonflikten ausgeführt.
- Gehostete Anmeldung und E-Mail-Versand noch nicht live verifiziert. Die Vorschau ist ohne echte Backend-Konfiguration. Kein Teamzugriff, kein automatisches Zusammenführen, keine Cloud-Rückrollhistorie.
