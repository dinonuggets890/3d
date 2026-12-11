# Zirbelwerk

Onepager für Zirbelwerk: 3D-Druck, 3D-Scan und Konstruktion in Augsburg.
Statische Seite mit Astro, Hosting bei Strato (Apache mit PHP), Anfragen per Formular an info@zirbelwerk.de.

- Vorschau (GitHub Pages, noindex, Formular sendet nicht): https://dinonuggets890.github.io/3d/
- Offene Platzhalter: [docs/platzhalter.md](docs/platzhalter.md)

## Aufbau der Seite

Eine Seite mit Ankern, dazu Impressum, Datenschutz, Danke-Seite und 404.

1. **Hero:** Das Logo wird Bahn für Bahn gedruckt, von unten nach oben (ein Klick darauf druckt es neu).
2. **Leistungen:** Ersatzteile, 3D-Scan, Konstruktion, Kleinserien und Prototypen, jeweils mit einer kurzen 2D-Animation, dazu das Druckvolumen.
3. **Material:** Datenblatt mit Hexagon (Netzdiagramm) je Grundmaterial, Faservarianten (CF, GF) als Schalter. Darunter der Materialberater mit fünf Fragen.
4. **Über mich, FAQ, Anfrage**, Footer.

Hell und dunkel folgen der Systemeinstellung. Animationen laufen nur, solange sie zu sehen sind, und entfallen bei „Bewegung reduzieren“.

## Befehle

| Befehl | Zweck |
| --- | --- |
| `npm ci` | Abhängigkeiten installieren (Node 22) |
| `npm run dev` | Entwicklungsserver auf http://localhost:4321 |
| `npm run build` | Live-Build nach `dist/`, inklusive `.htaccess`, `api/config.php` und Brotli-Dateien |
| `npm run preview` | gebauten Stand lokal ansehen |
| `npm run check` | nach dem Build: Titel, Beschreibungen, Strukturdaten, OG-Bild und Links prüfen |
| `npm run placeholders` | nach dem Build: `docs/platzhalter.md` neu schreiben |
| `npm run brand` | Logo-Dateien, Favicons, App-Icons und Vorschaubild `public/og/start.png` neu erzeugen (braucht Playwright mit Chromium) |
| `ASTRO_BASE=/3d PUBLIC_PREVIEW=1 npm run build` | Vorschau-Build wie auf GitHub Pages |

## Wo ändere ich was?

| Was | Wo |
| --- | --- |
| Name, Kontakt, Adresse, Druckvolumen, Spam-Schutz, Weiterleitungen alter Adressen | `src/config/site.ts` |
| Materialien, Varianten, Werte für Hexagon und Balken, „Gut für“, Hinweise | `src/data/materialien.ts` |
| Regeln des Materialberaters | `src/scripts/berater.ts` |
| Häufige Fragen | `src/data/faq.ts` |
| Formular: Kategorien | `src/config/anfrage.ts` |
| Texte der Abschnitte | `src/components/*.astro` (Hero, Leistungen, UeberMich, Anfrage) |
| Farben, Schriftgrößen, Abstände, hell und dunkel | `src/styles/global.css` |
| Logo-Geometrie | `src/lib/zirbel.ts`, danach `npm run brand` |
| Mailversand | `public/api/anfrage.php`, Einstellungen kommen beim Build aus `site.ts` nach `api/config.php` |

Platzhalter schreibt man als `[TODO …]` direkt in den Text. Sie erscheinen markiert, solange `site.flags.platzhalterSichtbar` an ist.
Sind alle erledigt, den Schalter auf `false` setzen.

## Strato einrichten

1. **Ordner und Domain:** Im Kundenbereich unter Domains die Domain zirbelwerk.de auf einen eigenen Ordner zeigen lassen, zum Beispiel `/zirbelwerk`. Der Deploy löscht in diesem Ordner alles, was nicht zur Website gehört.
2. **SSL:** Zertifikat für zirbelwerk.de und www.zirbelwerk.de aktivieren. Die `.htaccess` leitet auf https ohne www um.
3. **PHP:** Version 8.1 oder neuer einstellen.
4. **Postfach:** info@zirbelwerk.de anlegen. Das Formular sendet von dieser Adresse an diese Adresse, mit der Adresse der anfragenden Person als Antwortadresse.
5. **SFTP-Zugang:** im Kundenbereich nachsehen oder anlegen und als Secrets im GitHub-Repository hinterlegen (Settings, Secrets and variables, Actions): `STRATO_SFTP_HOST` (meist `ssh.strato.de`), `STRATO_SFTP_USER`, `STRATO_SFTP_PASSWORD`, `STRATO_SFTP_PATH` (zum Beispiel `/zirbelwerk`), optional `STRATO_KNOWN_HOSTS` (Ausgabe von `ssh-keyscan ssh.strato.de`).
6. **Deploy:** Actions, Workflow „Strato“, Run workflow. Alternativ `npm run build` und den Inhalt von `dist/` per SFTP hochladen, inklusive der Dateien, die mit einem Punkt beginnen.
7. **Prüfen nach dem ersten Deploy:**
   - Probe-Anfrage über das Formular senden, Eingang und Spam-Ordner kontrollieren.
   - `curl -sI -H 'Accept-Encoding: br' https://zirbelwerk.de/` sollte `content-encoding: br` zeigen.
   - `https://zirbelwerk.de/api/config.php` muss mit 403 oder 404 antworten.
   - `https://zirbelwerk.de/gibt-es-nicht` zeigt die 404-Seite.
8. **Rechtliches:** Impressum und Datenschutz enthalten Platzhalter und sollten vor dem Livegang geprüft werden. Bei Strato den Vertrag zur Auftragsverarbeitung abschließen.

## Aufbau des Codes

```
src/
  config/        zentrale Angaben (site.ts), Formularkategorien
  data/          Materialien und FAQ
  components/    Abschnitte der Seite (Astro, ohne Framework)
  scripts/       main.ts (Einblenden, Datenblatt, Berater, Formular), berater.ts (Regeln)
  lib/           Logo-Geometrie, SEO-Helfer, URL-Helfer
  layouts/       Grundgerüst mit Kopf, Fuß und Meta-Angaben
  pages/         Startseite, Impressum, Datenschutz, Danke, 404, Sitemap, robots.txt
  styles/        global.css
public/          Logo, Icons, OG-Bild, api/anfrage.php
integrations/    erzeugt beim Build .htaccess, api/config.php und Brotli-Dateien
scripts/         check.mjs, placeholders.mjs, brand.mjs
```

## Leitplanken

- Keine Anfragen an fremde Server: Schrift, Bilder und Skripte liegen auf dem eigenen Webspace. Keine Cookies, kein Tracking, kein Cookie-Banner.
- Ohne JavaScript bleibt alles nutzbar: Inhalte, Datenblatt (per CSS umschaltbar), FAQ und Formular. Mit JavaScript kommen Übergänge und der Berater dazu.
- Bewegung nur mit CSS und SVG, keine Canvas- oder 3D-Bibliotheken. Ein Skript für die ganze Seite, rund 5 KB gzip.
- Keine Angaben zu Geräten oder Scannern, keine erfundenen Zahlen, Kundenstimmen oder Referenzen. Was fehlt, steht als Platzhalter da.
- Das Logo ist eine freie Interpretation der Zirbelnuss aus runden Druckbahnen, einfarbig, und bildet kein Hoheitszeichen der Stadt Augsburg nach.

## Schrift

DM Sans (variabel, SIL Open Font License) als WOFF2 in `src/assets/fonts`, reduziert auf Latin mit deutschen Sonderzeichen.
