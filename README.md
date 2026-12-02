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
- Aufträge lassen sich nach Kunde, Adresse und Status filtern. Baustellenfotos werden, soweit unterstützt, verkleinert und können einzeln entfernt werden. Originale bei Bedarf separat sichern.
- Ein Tab mit veraltetem Datenstand wird beim Schreiben gewarnt, statt den neueren Stand zu überschreiben. Das ist kein Ersatz für Synchronisierung: am besten in nur einem Tab arbeiten.
- Die Entwässerungsfunktion berechnet nur die Fläche je Ablauf, keine Dimension.
- Die Rechnungsansicht ist ein Prototyp mit festem Umsatzsteuersatz von 19 %. Sie ist keine vollständige Rechnungs- oder Buchhaltungslösung.
- Der alte React-Entwurf war versehentlich als Text in der HTML-Datei enthalten. Er bleibt in der Git-Historie, ist aber keine lauffähige zweite App.

## Oberflächentest

In einem Node-Arbeitsverzeichnis Playwright installieren (`npm install --no-save playwright`, danach `npx playwright install chromium`). Die App wie oben starten und danach `node tests/smoke.cjs` im Projektordner ausführen. Für Desktop `DESKTOP=1 node tests/smoke.cjs`. Der Test verwendet ein frisches Browserprofil und erfundene Daten.

Rechenlogik separat testen: `node --test tests/aufmass.test.cjs`.
