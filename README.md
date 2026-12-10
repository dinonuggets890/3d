# Zirbelwerk

Website für Zirbelwerk, 3D-Druck- und Konstruktionsservice in Augsburg.

## Stand

Phase 1 (Konzept): Sitemap, Wireframes, drei Farb- und Schriftrichtungen, erstes Signet.
Noch kein Code der eigentlichen Website, der folgt nach Abstimmung des Konzepts.

- Konzept ansehen: `docs/konzept/phase-1/index.html` (über einen lokalen Server öffnen, z. B. `python3 -m http.server` im Ordner, sonst blockiert der Browser die Schriften)
- Online (GitHub Pages): https://dinonuggets890.github.io/3d/konzept/phase-1/
- Neu erzeugen: `python3 tools/design/build_concept.py`

## Veröffentlichung

`.github/workflows/pages.yml` baut bei jedem Push auf `claude/kind-bohr-03ag72` und veröffentlicht auf GitHub Pages.
Voraussetzung: In den Repo-Einstellungen unter Pages ist als Quelle „GitHub Actions“ gewählt.
Das Konzept trägt `noindex`, damit der Entwurf mit seinen Platzhaltern nicht in Suchmaschinen landet.

## Werkzeuge in `tools/design`

| Datei | Zweck |
| --- | --- |
| `signet.py` | Parametrisches Zapfenmodell, aus dem Punktwolke, Spiralgitter und Schuppenschichten entstehen |
| `palettes.json` | Die drei Paletten (Hell und Dunkel) |
| `contrast.py`, `build_checks.py` | WCAG-Kontrastprüfung aller Farbpaare, bricht bei Unterschreitung ab |
| `concept.src.html`, `build_concept.py` | Vorlage und Build des Konzeptdokuments |

Die Schriften in `docs/konzept/phase-1/fonts` stehen unter der SIL Open Font License und sind auf Latin mit deutschen Sonderzeichen reduziert.
