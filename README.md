# SpenglerOS

Browser-Prototyp für Kunden, Baustellen, Aufmaß, Rapporte, Rechnungsansichten und einfache Blechrechner. Der Einstieg ist `index.html`. Es gibt keinen Server und keinen Build-Schritt.

## Lokal starten

```sh
python3 -m http.server 8765
```

Danach `http://localhost:8765/` im Browser öffnen. Lokale Tests nicht mit echten Kunden-, Foto- oder Rechnungsdaten durchführen.

## Daten und Grenzen

- Daten liegen im Browserprofil auf der jeweiligen Adresse, nicht in der Cloud. Regelmäßig eine JSON-Sicherung unter **Start → Rechnungen → Mein Betrieb → Datensicherung** exportieren. Ein bestätigter Import ersetzt den lokalen Bestand.
- Das Baustellen-Aufmaß rechnet aktuell rechteckige Flächen mit einem Gesamtabzug. Es ist kein allgemeiner Flächenrechner.
- Spracheingabe ist eine Demo; ein ausgewähltes Lieferantendokument wird nicht automatisch ausgelesen.
- Die Entwässerungsfunktion berechnet nur die Fläche je Ablauf, keine Dimension.
- Die Rechnungsansicht ist ein Prototyp mit festem Umsatzsteuersatz von 19 %. Sie ist keine vollständige Rechnungs- oder Buchhaltungslösung.
- Der alte React-Entwurf war versehentlich als Text in der HTML-Datei enthalten. Er bleibt in der Git-Historie, ist aber keine lauffähige zweite App.

## Oberflächentest

In einem Node-Arbeitsverzeichnis Playwright installieren (`npm install --no-save playwright`, danach `npx playwright install chromium`). Die App wie oben starten und danach `node tests/smoke.cjs` im Projektordner ausführen. Für Desktop `DESKTOP=1 node tests/smoke.cjs`. Der Test verwendet ein frisches Browserprofil und erfundene Daten.
