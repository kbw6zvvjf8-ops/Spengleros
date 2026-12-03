# SpenglerOS

Browser-Prototyp für Kunden, Baustellen, Aufmaß, Rapporte, Rechnungsansichten und einfache Blechrechner. Der Einstieg ist `index.html`. Es gibt keinen Server und keinen Build-Schritt.

## Lokal starten

```sh
python3 -m http.server 8765
```

Danach `http://localhost:8765/` im Browser öffnen. Lokale Tests nicht mit echten Kunden-, Foto- oder Rechnungsdaten durchführen.

## Daten und Grenzen

- Daten liegen im Browserprofil auf der jeweiligen Adresse, nicht in der Cloud. Regelmäßig eine JSON-Sicherung unter **Start → Rechnungen → Mein Betrieb → Datensicherung** exportieren. Ein bestätigter Import ersetzt den lokalen Bestand.
- **Aufträge → Baustelle → Aufmaß:** Rechtecke, Dreiecke und Trapeze als Teilflächen oder Ausschnitte erfassen, alternativ bekannte m² direkt eintragen. Komma oder Punkt als Dezimaltrennzeichen. Der geschätzte Materialbedarf ist die Nettofläche plus gewählter Verschnitt, keine Zuschnittplanung. Alte Einzelaufmaße werden beim Öffnen angezeigt und erst beim Speichern ins neue Format übernommen. Ein Backup mit neuen Aufmaßen benötigt diese oder eine neuere App-Version.
- **Rapporte** können als Entwurf gespeichert, später geöffnet und getrennt abgerechnet werden. Eine Rechnung wird erst nach Bestätigung von Baustelle und Bruttobetrag angelegt. Materialvorlagen übernehmen Bezeichnung, Einheit und Einkaufspreis; sie sind keine Lagerverwaltung. Belege werden nicht automatisch ausgelesen.
- **Start → Lager:** Artikel mit Einheit, optionaler Artikelnummer und Mindestbestand erfassen. Der Anfangsbestand ist die erste Buchung; spätere Ein- und Ausgänge bleiben im Verlauf erhalten. Mengen sind bis auf drei Dezimalstellen buchbar. Ein Ausgang über dem Bestand ist gesperrt.
- **Auftrag → Material buchen:** Die Baustelle ist vorausgewählt, und die letzten Lagerbuchungen stehen im Auftrag. Zuordnung ist im Lager optional. Bei oder unter dem Mindestbestand erscheint Nachbestellbedarf; bei null steht „Ausverkauft“. Bestellungen, Rapporte und Rechnungen ändern Bestände nicht automatisch.
- **Start → Team & Zeiten:** Mitarbeiter mit Rolle und auf Wunsch Wochen-Soll anlegen. Nettozeiten nach Baustelle und Tag erfassen, korrigieren und in der Montag-bis-Sonntag-Übersicht filtern. Der Soll-Vergleich ist keine Lohnabrechnung und kein Überstundenkonto. Die gewählte Woche kann mit Personenfilter als CSV exportiert werden.
- Im **Rapport** können bereits erfasste, offene Baustellenzeiten ausgewählt werden. Sie ersetzen für diesen Rapport die manuelle Zeitangabe und werden mit einem gemeinsamen Stundensatz berechnet. Erst eine bestätigte Rechnung sperrt die zugeordneten Einträge für eine erneute Übernahme oder Bearbeitung. Namen und interne Zeitnotizen stehen nicht auf der Rechnung.
- Die Oberfläche verwendet Anthrazit und Orange; Rechnungen bleiben in der Druckansicht hell.
- Aufträge lassen sich nach Kunde, Adresse und Status filtern. Baustellenfotos werden, soweit unterstützt, verkleinert und können einzeln entfernt werden. Originale bei Bedarf separat sichern.
- Ein Tab mit veraltetem Datenstand wird beim Schreiben gewarnt, statt den neueren Stand zu überschreiben. Das ist kein Ersatz für Synchronisierung: am besten in nur einem Tab arbeiten.
- Die Entwässerungsfunktion berechnet nur die Fläche je Ablauf, keine Dimension.
- Die Rechnungsansicht ist ein Prototyp mit festem Umsatzsteuersatz von 19 %. Sie ist keine vollständige Rechnungs- oder Buchhaltungslösung.
- Der alte React-Entwurf war versehentlich als Text in der HTML-Datei enthalten. Er bleibt in der Git-Historie, ist aber keine lauffähige zweite App.

## Optionaler Cloud-Abgleich

Der manuelle Cloud-Abgleich ist im Code vorbereitet, aber standardmäßig ausgeschaltet. Bestehende Browserdaten und JSON-Sicherungen funktionieren unverändert. Einrichtung, Grenzen und Testbetrieb: [CLOUD.md](CLOUD.md).

## Oberflächentest

In einem Node-Arbeitsverzeichnis Playwright installieren (`npm install --no-save playwright`, danach `npx playwright install chromium`). Die App wie oben starten und danach `node tests/smoke.cjs` im Projektordner ausführen. Für Desktop `DESKTOP=1 node tests/smoke.cjs`. Der Test verwendet ein frisches Browserprofil und erfundene Daten.

Aufmaß-, Lager- und Zeitlogik separat testen: `node --test tests/*.test.cjs`.

Cloud-Browserablauf mit simuliertem Anbieter: `node tests/cloud-browser.cjs`. Für den echten lokalen SQL-Test optional `@electric-sql/pglite` zusätzlich installieren; ohne das Paket wird nur dieser eine Test übersprungen.
