# Doku-Fix

Offline-Web-App, die Texte für die Dokumentation in der Physiotherapie erzeugt: Dienstplan, Patientenkartei, Erstbefund, Verlauf, Therapiebericht, Werkzeuge. Die Texte werden in das Praxissystem kopiert.

Dieses Repo ist öffentlich. Hier steht nur Technik, nichts über Patienten oder die Praxis. Die ausführlichen Regeln stehen im Skill `doku-fix`. Gibt es ihn in der Sitzung, gilt er. Den aktuellen Stand hält `STAND.md` fest, alle Versionen stehen in `VERSIONEN.md`.

## So läuft die App

- Live: https://dokufix-app.github.io/ (GitHub Pages, Branch `main`)
- `index.html`: die App. Dazu `werkstatt.html` (Therapiebericht), `diktat.html`, `hausaufgaben.js`, `diagnose-kompass*.js`, `dienst-paket.js`
- Kein Server, kein Login. Alle Daten bleiben auf dem Gerät.
- Bibliotheken liegen lokal in `vendor/`. Die Schutzregel (CSP) sperrt fremde Adressen, also nichts von einem CDN laden.

## Ändern und veröffentlichen

1. Vor der Arbeit `git pull`. Oft laufen mehrere Sitzungen parallel, fremde Versionen nie überschreiben.
2. Änderung zuerst in die Testversion, mit Bild im Chat (iPad zuerst, iPhone daneben).
3. Veröffentlichen nur nach ausdrücklicher Freigabe.
4. Beim Veröffentlichen: `DF_VERSION` in `index.html` und `CACHE` in `sw.js` hochzählen, neue Dateien in `DATEIEN` eintragen, Zeile in `VERSIONEN.md` ergänzen, pushen, Pages-Build prüfen.

## Daten

- Zum Testen nur erfundene Patienten und Pläne. Sie dürfen nie in die veröffentlichte App.
- Das Formular der Praxis gehört nicht in den Code.
- Datenschutz- und Rechtsfragen von selbst ansprechen.

## Fachinhalte

- Nur aus Leitlinien und Studien, mit Quelle. Fehlt eine Quelle, die Lücke benennen.
- Alles Ungeprüfte heißt „Entwurf, fachlich prüfen“.
- Ändert sich ein Krankheitsbild, auch Tests, Patientenblatt und die Karte in Physio-Know angleichen.

## Verwandte Apps

Physio-Know (Wissen und Anatomie), Kraft-Fix, Rad-Fix und Nullpunkt (Repo `fix-apps`).
