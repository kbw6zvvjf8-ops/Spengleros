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
3. **Rapport und Rechnung trennen:** Rapport als Entwurf speichern und bewusst abrechnen. Anschließend den vollen Rechnungsworkflow fachlich prüfen; aktuelle Rechnung ist ein Prototyp mit festem 19-%-Satz. Druck und PDF wurden nicht als vollständiger produktiver Rechnungsprozess verifiziert.
4. **Platzhalter:** Spracheingabe ist eine Textsimulation; Lieferantenbelege werden nicht ausgelesen. Fachwissen ist eine Stichwortliste, keine vollständige Regelwerksdatenbank. Personal, Lager und Lieferanten sind in dieser veröffentlichten Codebasis nicht als nutzbare Module vorhanden.

## Testumfang

Chromium mit Mobil- und Desktop-Ansicht: Start und Navigation, Kunden, zwei Aufträge, Suche, Aufmaß mit Abzugsgrenze, Checkliste, Foto, Rechnung und Status, Firmendaten, Backup-Export, gültiger und abgelehnter Import, Wiederherstellung sowie voller Speicher. Alle vier Werkzeugansichten aufgerufen und mit Beispielen geprüft. Kein echtes iPhone, keine Produktivdaten und keine Veröffentlichung.
