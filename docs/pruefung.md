# Prüfprotokoll

Stand: 23. Dezember 2026, gemessen am Live-Build (`npm run build`) über `astro preview`, also ohne die Brotli- und Cache-Regeln von Strato.

## Lighthouse 12, Mobil (simuliertes langsames 4G, gedrosselte CPU)

| Seite | Performance | Barrierefreiheit | Best Practices | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Start | 100 | 100 | 100 | 100 | 1,7 s | 0 | 10 ms |
| 3D-Scan | 92 | 100 | 100 | 100 | 3,3 s | 0 | 60 ms |
| Materialien | 95 | 100 | 100 | 100 | 2,7 s | 0,029 | 100 ms |
| Ablauf und Preise | 97 | 100 | 100 | 100 | 2,6 s | 0,029 | 40 ms |
| Anfrage | 100 | 100 | 100 | 100 | 1,7 s | 0 | 0 ms |

**Einschränkung:** Der Messrechner hat keinen Grafikchip. Gemessen ist deshalb die Fassung mit Standbildern. Wie flüssig die 3D-Fassung läuft, lässt sich nur auf echten Geräten beurteilen, dieser Test steht noch aus. Sinkt die Bildrate, senkt die Seite die Auflösung der 3D-Fläche von selbst.

## JavaScript (gzip)

| Teil | Größe |
| --- | --- |
| Grundgerüst, auf jeder Seite | 2,9 KB |
| Einzelne interaktive Elemente | 0,6 bis 5,1 KB |
| 3D-Bibliothek und Bauteile, nur wenn eine 3D-Fläche gebraucht wird | 151 KB |

## Weitere Prüfungen

- `npm run check`: 16 Seiten, je genau eine h1, Titel und Beschreibungen in der Länge, Canonical, OG-Bild, JSON-LD ohne Platzhalter, keine toten internen Links oder Bilder.
- axe-core auf allen 16 Seiten bei 1280 Pixeln: keine Verstöße.
- Breiten 360, 768 und 1440 Pixel auf allen Seiten: kein horizontaler Überlauf, keine Skriptfehler, keine Anfragen an fremde Server.
- Ohne JavaScript: Startfilm als Bildfolge mit Text, alle Inhalte sichtbar.
- Ohne WebGL: Standbilder, Texte und Zeitleiste laufen mit.
- Bewegung: Pause-Knopf bleibt über Seitenwechsel gemerkt, `prefers-reduced-motion` wird beachtet.
- Formular-Backend: nur der Text der Bestätigung geändert, Syntax geprüft. Der letzte vollständige Test war am 11. Dezember 2026.
