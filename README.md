# Zirbelwerk

Website für Zirbelwerk, 3D-Druck, 3D-Scan und CAD-Konstruktion in Augsburg.
Gebaut mit Astro als statische Seite, Hosting bei Strato (Apache mit PHP), Anfragen per Formular an info@zirbelwerk.de.

- Vorschau (GitHub Pages, noindex, Formular sendet nicht): https://dinonuggets890.github.io/3d/
- Konzept Phase 1: https://dinonuggets890.github.io/3d/konzept/phase-1/
- Offene Platzhalter: [docs/platzhalter.md](docs/platzhalter.md)

## Befehle

| Befehl | Zweck |
| --- | --- |
| `npm ci` | Abhängigkeiten installieren (Node 22) |
| `npm run dev` | Entwicklungsserver auf http://localhost:4321 |
| `npm run build` | Live-Build nach `dist/`, inklusive `.htaccess`, `api/config.php` und Brotli-Dateien |
| `npm run preview` | gebauten Stand lokal ansehen |
| `ASTRO_BASE=/3d PUBLIC_PREVIEW=1 npm run build` | Vorschau-Build wie auf GitHub Pages |
| `npm run placeholders` | nach dem Build: `docs/platzhalter.md` neu schreiben |
| `npm run brand` | nach dem Build: Logo-Dateien, Favicons und OG-Bilder neu erzeugen (braucht Python mit fontTools und Playwright) |

## Wo ändere ich was?

| Was | Wo |
| --- | --- |
| Name, Kontakt, Adresse, Einzugsgebiet, Schalter (Referenzen, Platzhalter sichtbar), Spam-Schutz | `src/config/site.ts` |
| Seitentitel, Beschreibungen, Keywords, Sitemap | `src/config/pages.ts` |
| Preise „ab“, typische Dauer, Preisfaktoren | `src/config/preise.ts` |
| Ablauf in sechs Schritten | `src/config/ablauf.ts` |
| Formular: Kategorien, Einsatzbereiche, Zustand des Originals | `src/config/anfrage.ts` |
| Texte der sechs Leistungsseiten | `src/content/leistungen/*.md` |
| Materialien mit Werten, Vor- und Nachteilen | `src/content/materialien.json` |
| Häufige Fragen | `src/content/faq.json` |
| Referenzen (erst echte, freigegebene Projekte) | `src/content/projekte/*.md`, dann `site.flags.referenzen` auf `true` |
| Farben, Schriftgrößen, Abstände | `src/styles/global.css` |
| Logo-Geometrie | `src/lib/zirbel.ts`, danach `npm run build && npm run brand` |
| Mailversand | `public/api/anfrage.php`, Einstellungen kommen beim Build aus `site.ts` nach `api/config.php` |
| 301-Weiterleitungen | `site.redirects`, landen beim Build in `.htaccess` |

Platzhalter schreibt man im Code als `<Ph>Telefon</Ph>` (wird zu „[TODO Telefon]“), in Markdown als `[TODO …]`, `[PREIS]` oder `[BEISPIEL]`.
Sind alle erledigt, `site.flags.platzhalterSichtbar` auf `false` setzen.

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

## Aufbau

```
src/
  config/        zentrale Angaben, Seitenregister, Preise, Ablauf, Formularoptionen
  content/       Leistungen (Markdown), Materialien und FAQ (JSON), Referenzen
  components/    Abschnitte und interaktive Visuals (Astro, ohne Framework)
  scripts/       boot.ts lädt Islands erst, wenn sie gebraucht werden
    engine/      Canvas-Renderer für die Schichtmodelle (Druck, Scan, Drahtgitter)
    islands/     je ein kleines Skript pro interaktivem Element
  lib/           Geometrie (Signet, Kartenteile, Prüfstand), SEO-Helfer
  pages/         Seiten, Sitemap, robots.txt
public/          Logo, Icons, OG-Bilder, api/anfrage.php
integrations/    erzeugt beim Build .htaccess, api/config.php und Brotli-Dateien
scripts/         brand.mjs, placeholders.mjs
tools/design/    Kontrastprüfung, Konzept-Build, Wortmarke als Pfade
```

## Leitplanken

- Keine Anfragen an fremde Server: Schriften, Bilder und Skripte liegen auf dem eigenen Webspace, keine Cookies, kein Cookie-Banner.
- Alles funktioniert ohne JavaScript: Inhalte, Materialtabelle mit Filtern, FAQ und Formular. Mit JavaScript kommen Animationen, Rechner und Berater dazu.
- Bewegung lässt sich über den Pause-Knopf in der Kopfzeile anhalten und folgt `prefers-reduced-motion`.
- Budget: JavaScript pro Seite unter 30 KB gzip, Canvas-Engine nur auf Seiten, die sie brauchen.
- Keine erfundenen Fakten, Zahlen, Kundenstimmen oder Referenzen. Was fehlt, steht als Platzhalter da.
- Das Signet ist eine freie Interpretation der Zirbelnuss in Grün und Gold, ohne Schild, Krone oder Gesicht, und bildet kein Hoheitszeichen der Stadt Augsburg nach.

## Schriften

Archivo und Martian Mono, beide unter der SIL Open Font License, als variable WOFF2 in `src/assets/fonts`, reduziert auf Latin mit deutschen Sonderzeichen.

## Konzept (Phase 1)

`docs/konzept/phase-1/` mit Sitemap, Wireframes und Gestaltungsrichtungen, neu erzeugen mit `python3 tools/design/build_concept.py`.
Die Werkzeuge in `tools/design` prüfen außerdem alle Farbpaare auf WCAG-Kontrast (`npm run check:contrast`).
