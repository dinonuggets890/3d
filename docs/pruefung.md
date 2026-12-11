# Prüfprotokoll

Stand: 11. Dezember 2026, gemessen am Live-Build (`npm run build`) über `astro preview`, also ohne die Brotli- und Cache-Regeln von Strato. Auf Strato fällt die Übertragung eher kleiner aus.

## Lighthouse 12, Mobil (simuliertes langsames 4G, vierfach gedrosselte CPU)

| Seite | Performance | Barrierefreiheit | Best Practices | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Start | 100 | 100 | 100 | 100 | 1,7 s | 0,015 | 20 ms |
| Ersatzteile nachbauen | 100 | 100 | 100 | 100 | 1,7 s | 0 | 20 ms |
| 3D-Scan | 99 | 100 | 100 | 100 | 1,8 s | 0 | 0 ms |
| CAD-Konstruktion | 100 | 100 | 100 | 100 | 1,7 s | 0 | 30 ms |
| Prototypen und Mehrfarbdruck | 99 | 100 | 100 | 100 | 1,8 s | 0 | 0 ms |
| Materialien | 100 | 100 | 100 | 100 | 1,7 s | 0 | 0 ms |
| Ablauf und Preise | 100 | 100 | 100 | 100 | 1,7 s | 0,003 | 30 ms |
| Über mich | 100 | 100 | 100 | 100 | 1,7 s | 0 | 0 ms |
| Anfrage | 100 | 100 | 100 | 100 | 1,7 s | 0 | 10 ms |
| FAQ | 100 | 100 | 100 | 100 | 1,7 s | 0 | 0 ms |

Desktop, Startseite: 100 in allen vier Kategorien, LCP 0,4 s, CLS 0.
Ziele aus dem Briefing: LCP unter 1,8 s, CLS unter 0,05, Lighthouse ab 95.

## Budgets (gzip, Handy-Viewport)

| Seite | JS beim Laden | JS nach komplettem Scrollen | CSS (inline) |
| --- | --- | --- | --- |
| Start | 3,1 KB | 12,0 KB | 13,9 KB |
| Leistungsseiten | 8,0 KB | 8,4 bis 9,2 KB | 11,8 KB |
| Materialien | 2,2 KB | 5,3 KB | 9,3 KB |
| Ablauf und Preise | 8,4 KB | 9,0 KB | 8,2 KB |
| Über mich | 2,2 KB | 3,8 KB | 8,3 KB |
| Anfrage | 4,6 KB | 4,6 KB | 7,5 KB |
| FAQ | 2,9 KB | 2,9 KB | 6,5 KB |

Ziel: JS unter 30 KB, CSS unter 40 KB. Keine Anfragen an fremde Server, zwei selbst gehostete variable Schriften.

## Weitere Prüfungen

- `npm run check`: 16 Seiten, je genau eine h1, Titel unter 60 und Beschreibung unter 155 Zeichen, Canonical, OG-Bild vorhanden, JSON-LD lesbar und ohne Platzhalter, keine toten internen Links oder Bilder, Sitemap-Einträge existieren.
- Strukturdaten: ProfessionalService, WebSite, Person, Service, BreadcrumbList, FAQPage. FAQ-Antworten mit offenen Platzhaltern bleiben bis zur Freigabe draußen.
- Breiten 360, 390, 768 und 1440 Pixel, hell und dunkel: kein horizontaler Überlauf, keine Skriptfehler.
- Ohne JavaScript: alle Inhalte sichtbar, Materialtabelle mit Filtern, FAQ zum Aufklappen, Formular als ein Formular mit allen Feldern und Versand per POST. Bedienelemente, die nur mit JavaScript funktionieren, sind dann ausgeblendet.
- Schriften decken alle Zeichen ab, die auf den Seiten vorkommen.
- Bewegung: Pause-Knopf in der Kopfzeile und im Handy-Menü, `prefers-reduced-motion` wird beachtet.
- Formular-Backend (`public/api/anfrage.php`) lokal mit PHP 8 getestet: gültige Anfrage, Pflichtfelder, Honeypot, zu schnelles Absenden, fremde Herkunft, Versand ohne JavaScript mit Weiterleitung auf die Dankeseite, falsche Methode, Rate-Limit ab der sechsten Anfrage pro Stunde, keine Header-Injection über Namen oder Betreff.
