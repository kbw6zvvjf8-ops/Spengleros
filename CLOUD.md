# Cloud-Abgleich für SpenglerOS

Die Vorschau startet ohne Verbindung. Keine Anmeldung und keine Datenübertragung sind aktiv, solange `cloud-config.js` leer bleibt. Erst mit erfundenen Testdaten und einem getrennten Projekt einrichten; keine Betriebs- oder Kundendaten in der Entwicklungsumgebung hinterlegen.

## Einrichtung für einen Testbetrieb

1. Im eigenen Supabase-Projekt eine passende Region wählen. `supabase/spengler-sync.sql` im SQL Editor des **Testprojekts** ausführen. Die Migration erzeugt den Snapshot-Store, Leserechte nur für das jeweilige Konto und eine Schreibfunktion mit Versionsprüfung.
2. In Authentication nur das gewünschte Testkonto vorab anlegen und öffentliche Registrierung deaktivieren. Standardmäßig meldet sich dieses Testkonto mit einem eigenen Passwort an; das Passwort privat im Supabase-Dashboard bzw. Anmeldeformular eingeben. Nie hier im Chat oder Git teilen. Für optionalen E-Mail-Code (`auth:"otp"`) muss die gehostete E-Mail-Vorlage `{{ .Token }}` enthalten; [bei neuen Free-Projekten ist dafür in der Regel eigener SMTP nötig](https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier).
3. In `cloud-config.js` die Projekt-URL `https://<projekt>.supabase.co` und den **Publishable Key** (`sb_publishable_…`) eintragen. Nie den Secret Key, Service Role Key, Datenbankpasswort, Login-Token oder SMTP-Zugang in Git oder die Website übernehmen.
4. Über HTTPS bereitstellen. Auf beiden Geräten dieselbe App und dasselbe freigeschaltete Konto verwenden. Unter **Start → Rechnungen → Mein Betrieb → Cloud-Abgleich** anmelden.

## Funktionsweise

- Manueller Abgleich des kompletten gespeicherten Stands, kein Hintergrunddienst und keine Zusammenführung einzelner Änderungen. Pro Konto gibt es eine private Kopie, keinen geteilten Teamzugang. Erst nach Klick und Bestätigung wird der Stand hochgeladen.
- Auf dem ersten Gerät beginnen, auf dem die vollständigen Daten liegen. Auf einem neuen Gerät zuerst laden. Bei nicht zusammenpassenden Versionen bleibt ein Upload gesperrt. Vor Ersetzen eines bestehenden lokalen Stands muss dieser als Datei gesichert werden. Die Meldung zum Download bedeutet nicht, dass die Datei tatsächlich auf dem Gerät angekommen ist; vor dem Laden prüfen.
- Lokale Datensätze bleiben nach Abmelden erhalten. Für unterschiedliche Betriebe oder Konten getrennte Browserprofile benutzen. Die Anmeldung bleibt nur in dem aktiven Tab und muss nach Neuladen erneut erfolgen. Der Upload ist auf 4 MiB begrenzt. Es gibt keine automatische Cloud-Rückrollhistorie. JSON-Sicherungen weiterhin separat aufbewahren.
- Rechnungen und Zeiteinträge können sensible Angaben enthalten. Bis Berechtigungen, Sicherung und Wiederherstellung für den tatsächlichen Betrieb geprüft wurden, nur mit Testdaten arbeiten.

Quellen: [Supabase Passwortlose Anmeldung](https://supabase.com/docs/guides/auth/auth-email-passwordless), [E-Mail-Vorlagen](https://supabase.com/docs/guides/auth/auth-email-templates), [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security).
