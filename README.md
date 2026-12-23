# Zirbelwerk

Onepager für Zirbelwerk: 3D-Druck nach Maß in Augsburg.
Statische Seite mit Astro, Hosting bei Strato (Apache mit PHP), Anfragen per Formular an info@zirbelwerk.de.

- Vorschau (GitHub Pages, noindex, Formular sendet nicht): https://dinonuggets890.github.io/3d/
- Offene Platzhalter: [docs/platzhalter.md](docs/platzhalter.md)
- Inhalte ändern und hochladen: [Editor](#editor), Start mit `npm run editor`

## Aufbau der Seite

Eine Seite mit Ankern, dazu Impressum, Datenschutz, Danke-Seite und 404.

1. **Einstieg:** Zahnräder als flache 2D-Animation, die beim Scrollen Szene für Szene weitergeht: Ein Teil fehlt, es wird Maß genommen, gezeichnet, gedruckt, und es passt.
2. **Leistungen:** Maßanfertigung, Ersatzteile, Vermessung, Kleinserien und Prototypen, jede mit kleiner 2D-Animation. Ein Klick führt zum Formular mit vorgewählter Kategorie. Dazu der Druckraum: Maße eingeben und sehen, ob das Teil hineinpasst.
3. **Material:** Farbfläche mit Sechseck, das sich je Material verformt, dazu die Werte. Faservarianten (CF, GF) als Schalter.
4. **Materialberater:** fünf Fragen, eine Empfehlung.
5. **Bisherige Projekte** und **Bewertungen:** eingebaut, aber ausgeschaltet, bis es echte Einträge gibt.
6. **Über mich, FAQ, Anfrage**, Footer.

Reihenfolge und Sichtbarkeit der Bereiche nach dem Hero steuert `inhalte/bereiche.json` (im Editor: Bereiche).

Es gibt eine feste Farbwelt, keinen eigenen Dunkelmodus. Animationen laufen nur, solange sie zu sehen sind, lassen sich oben anhalten und entfallen bei „Bewegung reduzieren“.

## Befehle

| Befehl | Zweck |
| --- | --- |
| `npm ci` | Abhängigkeiten installieren (Node 22.23.4 oder neuer, am besten die aktuelle LTS) |
| `npm run editor` | Editor mit Live-Vorschau öffnen, siehe unten |
| `npm run dev` | Entwicklungsserver auf http://localhost:4321 |
| `npm run build` | Live-Build nach `dist/`, inklusive `.htaccess`, `api/config.php` und Brotli-Dateien |
| `npm run preview` | gebauten Stand lokal ansehen |
| `npm run check` | nach dem Build: Titel, Beschreibungen, Strukturdaten, OG-Bild und Links prüfen |
| `npm run placeholders` | nach dem Build: `docs/platzhalter.md` neu schreiben |
| `npm run brand` | Logo-Dateien, Favicons, App-Icons und Vorschaubild `public/og/start.png` neu erzeugen (braucht Playwright mit Chromium und Python 3 mit fontTools) |
| `ASTRO_BASE=/3d PUBLIC_PREVIEW=1 npm run build` | Vorschau-Build wie auf GitHub Pages |

## Editor

Einmalig:

1. Node in der aktuellen LTS-Version von https://nodejs.org installieren (mindestens 22.23.4, das verlangt Astro). Unter Windows geht auch `winget install OpenJS.NodeJS.LTS` in PowerShell. Danach das Terminal neu öffnen.
2. Das Projekt mit Git holen, am besten in einen Ordner außerhalb von Dropbox oder OneDrive (die sperren beim Installieren Dateien, `npm ci` bricht dann mit EBUSY ab). Gesichert wird über Git und GitHub:

```
git clone -b claude/modest-bardeen-atxkfo https://github.com/dinonuggets890/3d.git C:\Projekte\zirbelwerk
cd C:\Projekte\zirbelwerk
npm ci
npm run editor
```

Später holt `git pull` den neuesten Stand. Nach einem Update von Node oder wenn sich `package-lock.json` geändert hat, noch einmal `npm ci`.
Die Meldung von `npm audit` über `css-what` betrifft nur das Bauen eigener SVG-Dateien und kann bleiben. `npm audit fix --force` nicht ausführen, das installiert eine alte Astro-Version.

Öffnet http://127.0.0.1:4400 im Browser. Links die Bereiche, in der Mitte die Felder, rechts die Live-Vorschau (Desktop, Tablet, Handy).
Alles wird beim Tippen gespeichert, in `inhalte/*.json`. Beenden mit Strg+C im Terminal.

- **Bereiche:** jeden Bereich ein- und ausschalten, Reihenfolge ändern, festlegen, was oben im Menü steht. Jede Bereichsseite hat oben denselben Schalter.
- **Listen** (Projekte, Bewertungen, FAQ, Materialien, Abschnitte von Impressum und Datenschutz): hinzufügen, entfernen, verschieben, einzeln aus- und einschalten.
- **Fotos** (Projekte, Über mich): „Foto hochladen“ legt das Bild in `inhalte/bilder/`. Beim Bauen wird es verkleinert und als WebP ausgeliefert, nicht verwendete Fotos werden nicht hochgeladen.
- **Platzhalter** in Texten: `{name}`, `{inhaber}`, `{stadt}`, `{email}`, `{telefon}`, `{volumen}`, in Impressum und Datenschutz zusätzlich `{anschrift}`, `{hoster}`, `{ust}`, `{bestaetigung}`, `{anfragenProStunde}`, `{stand}`, `{jahr}`. Ein Klick auf den Platzhalter unter dem Feld fügt ihn ein.
- **Textformat:** `**fett**`, `[Linktext](/datenschutz)` oder `[Linktext](https://…)`, Leerzeile für einen neuen Absatz, Zeilen mit `- ` werden zur Liste. HTML wird nicht ausgeführt.
- **Veröffentlichen:** Zugangsdaten eingeben (Strato: SFTP, Server `ssh.strato.de`, Port 22, Benutzer und Passwort aus dem Kundenbereich, Zielordner wie in Schritt 1 unten), dann „Bauen und hochladen“. Der Editor baut die Seite, prüft sie, warnt bei offenen Platzhaltern und lädt nur geänderte Dateien hoch. „Nur testen“ zeigt vorher, was passieren würde.
- **Git:** „In Git sichern“ committet `inhalte/` und pusht auf Wunsch. So bleibt der Stand erhalten und der GitHub-Workflow baut denselben Inhalt.

Zum Hochladen:

- SFTP ist voreingestellt und verschlüsselt. FTPS geht auch, reines FTP nur im Notfall.
- Beim ersten SFTP-Kontakt merkt sich der Editor den Schlüssel des Servers. Meldet sich der Server später mit einem anderen Schlüssel, bricht er ab.
- Auf dem Server liegt `.zirbelwerk-deploy.json`: die Liste der hochgeladenen Dateien mit Prüfsumme (per `.htaccess` gesperrt). Gelöscht werden nur Dateien aus dieser Liste und nur mit „Alte Dateien entfernen“. `api/.data` (Spam-Schutz des Formulars) wird nie angefasst. Lädt einmal der GitHub-Workflow hoch, verschwindet diese Liste, und der Editor lädt beim nächsten Mal einfach alles neu.
- Zugangsdaten liegen nur auf diesem Rechner, außerhalb des Projektordners und damit auch nicht im Git oder in Dropbox: unter Windows in `%LOCALAPPDATA%\Zirbelwerk-Editor`, auf dem Mac in `~/Library/Application Support/Zirbelwerk-Editor`, unter Linux in `~/.config/zirbelwerk-editor`. Das Passwort nur, wenn „Passwort merken“ an ist, dann allerdings unverschlüsselt.
- Der Editor lauscht nur auf 127.0.0.1 und ist von außen nicht erreichbar.

Startet die Vorschau nicht, steht der Grund im Terminal und in der Vorschau-Fläche.

Ports ändern, falls 4400 oder 4401 belegt sind:

- PowerShell: `$env:EDITOR_PORT=4410; $env:EDITOR_VORSCHAU_PORT=4411; npm run editor`
- macOS und Linux: `EDITOR_PORT=4410 EDITOR_VORSCHAU_PORT=4411 npm run editor`

Liegt das Projekt doch in Dropbox: vor `npm ci` die Synchronisierung pausieren. Außerdem sollte Dropbox `node_modules`, `dist` und `.astro` nicht synchronisieren: Das sind zehntausende Dateien, sie werden ständig neu geschrieben, und Teile davon passen nur zu einem Betriebssystem. In PowerShell im Projektordner (die Ordner müssen schon existieren, also nach `npm ci` und dem ersten Bauen):

```
Set-Content -Path node_modules, dist, .astro -Stream com.dropbox.ignored -Value 1
```

## Wo ändere ich was?

Inhalte am besten im Editor. Ohne Editor gehen dieselben Änderungen direkt in den JSON-Dateien.

| Was | Wo |
| --- | --- |
| Name, Kontakt, Anschrift, Druckvolumen, Seitentitel, Kopf- und Fußzeile | Editor: Allgemein · `inhalte/allgemein.json` |
| Bereiche an/aus, Reihenfolge, Menü | Editor: Bereiche · `inhalte/bereiche.json` |
| Texte von Start, Leistungen, Über mich, FAQ, Anfrage | Editor · `inhalte/start.json`, `leistungen.json`, `ueber.json`, `faq.json`, `anfrage.json` |
| Materialien, Varianten, Werte für die Balken, Texte des Beraters | Editor: Material und Materialberater · `inhalte/material.json` |
| Projekte, Bewertungen | Editor · `inhalte/projekte.json`, `inhalte/stimmen.json`, Fotos in `inhalte/bilder/` |
| Impressum, Datenschutz, Umsatzsteuer, Hoster | Editor: Rechtliches · `inhalte/rechtliches.json` |
| Formular: Auswahl, Beschriftungen, Spam-Schutz | Editor: Anfrage · `inhalte/anfrage.json` |
| Regeln des Materialberaters | `src/scripts/berater.ts` |
| Weiterleitungen alter Adressen | `src/config/site.ts` |
| Farben, Schriftgrößen, Abstände | `src/styles/global.css` |
| Farbwelten der Materialien im Datenblatt | `src/lib/materialbild.ts` |
| Animation im Einstieg | Zeichnung und Übergänge in `src/components/Film.astro`, Ablauf in `src/scripts/film.ts`, Zahnräder in `src/lib/zahnrad.ts` |
| Kleine Animationen der Leistungen | `src/components/Motiv.astro` |
| Logo-Geometrie | `src/lib/marke.ts`, danach `npm run brand` |
| Mailversand | `public/api/anfrage.php`, Einstellungen kommen beim Build nach `api/config.php` |

Platzhalter schreibt man als `[TODO …]` direkt in den Text. Sie erscheinen markiert, solange im Editor unter Allgemein „Offene Platzhalter markieren“ an ist.
Sind alle erledigt, den Schalter ausschalten.

## Strato einrichten

1. **Ordner und Domain:** Im Kundenbereich unter Domains die Domain zirbelwerk.de auf einen eigenen Ordner zeigen lassen, zum Beispiel `/zirbelwerk`. Der Deploy löscht in diesem Ordner alles, was nicht zur Website gehört.
2. **SSL:** Zertifikat für zirbelwerk.de und www.zirbelwerk.de aktivieren. Die `.htaccess` leitet auf https ohne www um.
3. **PHP:** Version 8.1 oder neuer einstellen.
4. **Postfach:** info@zirbelwerk.de anlegen. Das Formular sendet von dieser Adresse an diese Adresse, mit der Adresse der anfragenden Person als Antwortadresse.
5. **SFTP-Zugang:** im Kundenbereich nachsehen oder anlegen. Für den Editor reicht das. Für den GitHub-Workflow zusätzlich als Secrets im GitHub-Repository hinterlegen (Settings, Secrets and variables, Actions): `STRATO_SFTP_HOST` (meist `ssh.strato.de`), `STRATO_SFTP_USER`, `STRATO_SFTP_PASSWORD`, `STRATO_SFTP_PATH` (zum Beispiel `/zirbelwerk`), optional `STRATO_KNOWN_HOSTS` (Ausgabe von `ssh-keyscan ssh.strato.de`).
6. **Deploy:** im [Editor](#editor) unter Veröffentlichen. Alternativ Actions, Workflow „Strato“, Run workflow (baut den Stand aus dem Repository, also vorher im Editor „In Git sichern“), oder `npm run build` und den Inhalt von `dist/` per SFTP hochladen, inklusive der Dateien, die mit einem Punkt beginnen.
7. **Prüfen nach dem ersten Deploy:**
   - Probe-Anfrage über das Formular senden, Eingang und Spam-Ordner kontrollieren.
   - `curl -sI -H 'Accept-Encoding: br' https://zirbelwerk.de/` sollte `content-encoding: br` zeigen.
   - `https://zirbelwerk.de/api/config.php` muss mit 403 oder 404 antworten.
   - `https://zirbelwerk.de/gibt-es-nicht` zeigt die 404-Seite.
8. **Rechtliches:** Impressum und Datenschutz enthalten Platzhalter und sollten vor dem Livegang geprüft werden. Bei Strato den Vertrag zur Auftragsverarbeitung abschließen.

## Aufbau des Codes

```
inhalte/         alle Texte und Einstellungen als JSON, Fotos in bilder/ (pflegt der Editor)
editor/          Editor: server.mjs (lokaler Server), schema.js (Felder), deploy.mjs (Hochladen), ui/
src/
  config/        site.ts bringt inhalte/ in feste Form, Formularkategorien
  data/          Materialien (aus inhalte/material.json)
  components/    Abschnitte der Seite (Astro, ohne Framework)
  scripts/       boot.ts (Start, Auftritte), seite.ts (Menü, Datenblatt, Berater, Formular), berater.ts (Regeln),
                 film.ts (Szenen im Einstieg), druckraum.ts
  lib/           inhalte.ts (lädt inhalte/), text.ts (Platzhalter und Textformat), Logo, SEO, URL, Bilder
  layouts/       Grundgerüst mit Kopf, Fuß und Meta-Angaben
  pages/         Startseite, Impressum, Datenschutz, Danke, 404, Sitemap, robots.txt
  styles/        global.css
public/          Logo, Icons, Vorschaubild, api/anfrage.php
integrations/    erzeugt beim Build .htaccess, api/config.php und Brotli-Dateien
scripts/         check.mjs, placeholders.mjs, brand.mjs
```

## Leitplanken

- Keine Anfragen an fremde Server: Schrift, Bilder und Skripte liegen auf dem eigenen Webspace. Keine Cookies, kein Tracking, kein Cookie-Banner.
- Ohne JavaScript bleibt alles nutzbar: Inhalte, Datenblatt (per CSS umschaltbar), FAQ und Formular. Mit JavaScript kommen Übergänge und der Berater dazu.
- Nur flache 2D-Animation mit CSS und SVG, keine Canvas-, 3D- oder Animationsbibliotheken. Ein Skript für die ganze Seite, rund 8 KB. Bewegt werden vor allem Position und Deckkraft, damit es auch auf schwachen Geräten flüssig bleibt.
- Im Mittelpunkt steht das maßgeschneiderte Teil. Der 3D-Scan ist nur ein Hilfsmittel für schwierige Formen.
- Die Seite speichert nichts im Browser, auch nicht die Pause-Taste. Das steht so in der Datenschutzerklärung.
- Keine Angaben zu konkreten Geräten oder Scannern, keine erfundenen Zahlen, Kundenstimmen oder Referenzen. Was fehlt, steht als Platzhalter da.
- Bewertungen nur echt und mit Zustimmung, mit einem Hinweis, wie die Echtheit sichergestellt wird (§ 5b Abs. 3 UWG). Keine Bewertungs-Strukturdaten für die eigene Firma.
- Das Logo ist eine freie Interpretation der Zirbelnuss aus drei Druckschichten: Die Fugen bilden ein Z, das orange Teil steht für das Ersatzteil. Es bildet kein Hoheitszeichen der Stadt Augsburg nach.

## Schrift

Zirbelwerk Sans als WOFF2 in `src/assets/fonts`: Mona Sans (variabel, SIL Open Font License), reduziert auf Latin mit deutschen Sonderzeichen. Die Lizenz verlangt für gekürzte Fassungen einen eigenen Namen. DM Sans im selben Ordner nutzt nur noch der Editor.
