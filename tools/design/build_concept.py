"""Baut docs/konzept/phase-1/index.html aus concept.src.html.
Erzeugt die Signet-Symbole aus signet.py, rechnet Kontraste aus palettes.json nach
und misst die Schriftdateien. Aufruf: python3 tools/design/build_concept.py"""
import json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'docs', 'konzept', 'phase-1')
sys.path.insert(0, HERE)
import signet as S

# --- Signet-Symbole -------------------------------------------------------
def scales_svg(anim=False):
    q = S.scales(); top = max(k for *_, k in q); out = []; j = {}
    for x, y, w, h, k in q:
        c = 'var(--sig-top,currentColor)' if k == top else 'currentColor'
        j[k] = j.get(k, -1) + 1
        a = f' class="ly" style="--i:{k};--j:{j[k]}"' if anim else ''
        out.append(f'<rect{a} x="{x:.2f}" y="{y:.2f}" width="{w:.2f}" height="{h:.2f}" rx="{h/2:.2f}" fill="{c}"/>')
    out.append('<rect x="14" y="60" width="36" height="1.6" rx=".8" fill="var(--sig-bed,currentColor)"/>')
    return ''.join(out)
FAV = ('<rect x="6.5" y="1" width="3" height="2" rx="1" fill="var(--sig-top,currentColor)"/>'
       '<rect x="4" y="4" width="8" height="2" rx="1" fill="currentColor"/>'
       '<rect x="2.5" y="7" width="11" height="2" rx="1" fill="currentColor"/>'
       '<rect x="3" y="10" width="10" height="2" rx="1" fill="currentColor"/>'
       '<rect x="5" y="13" width="6" height="2" rx="1" fill="currentColor"/>')
WIRE = (f'<path d="{S.outline()}" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>'
        + ''.join(f'<path d="{d}" fill="none" stroke="currentColor" stroke-width=".75" stroke-linecap="round"/>'
                  for d in S.helices(8, 4.6) + S.helices(13, -2.9, 0.12)))
PTS = ''.join(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{r:.2f}" fill="currentColor" opacity="{o:.2f}"/>' for x, y, r, o in S.points())
# Hintergrundmuster: Kanal- und Lechlinien über technischem Raster
grid = ''.join(f'<path d="M{x} 0V240"/>' for x in range(0, 401, 20)) + ''.join(f'<path d="M0 {y}H400"/>' for y in range(0, 241, 20))
flow = ['M-10 70C70 50 120 100 200 82S330 40 410 66', 'M-10 108C80 92 130 140 210 122S340 86 410 104',
        'M-10 168C60 150 150 196 230 176S350 150 410 160', 'M-10 200C90 188 160 226 250 210S360 186 410 198']
PAT = (f'<g stroke="currentColor" stroke-width=".5" opacity=".55" fill="none">{grid}</g>'
       + ''.join(f'<path d="{d}" fill="none" stroke="currentColor" stroke-width="1.6"/>' for d in flow))
SYMBOLS = (f'<symbol id="sig" viewBox="0 0 64 64">{scales_svg()}</symbol>'
           f'<symbol id="fav" viewBox="0 0 16 16">{FAV}</symbol>'
           f'<symbol id="wire" viewBox="0 0 64 64">{WIRE}</symbol>'
           f'<symbol id="pts" viewBox="0 0 64 64">{PTS}</symbol>'
           f'<symbol id="pat" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice">{PAT}</symbol>')
SIG_ANIM = f'<svg viewBox="0 0 64 64" aria-hidden="true">{scales_svg(anim=True)}</svg>'

# --- Kontraste --------------------------------------------------------------
subprocess.run([sys.executable, os.path.join(HERE, 'contrast.py'), os.path.join(HERE, 'palettes.json')], check=True)
from contrast import cr
from build_checks import CHECKS
P = json.load(open(os.path.join(HERE, 'palettes.json')))
def contrast(t): return [[l, f, b, round(cr(t[f], t[b]), 2), m, cr(t[f], t[b]) >= m] for l, f, b, m in CHECKS]

fs = lambda n: os.path.getsize(os.path.join(OUT, 'fonts', n))
DIRS = [
 dict(id='A', name='Typenschild', fh='Archivo, sans-serif', fhw=800, fhs='125%', fhl='-.01em', fb='Archivo, sans-serif',
      fonts='Archivo, breit für Titel, normal für Text', files=1, bytes=fs('archivo.woff2'),
      idea='Anthrazit ist die große Fläche, wie ein Typenschild an einer Maschine. Signalrot nur für Handlungen, Tannengrün für Materialkarten, Gold als feine Maßlinie. Wirkt am meisten nach Werkstatt und hält im Dunkelmodus am besten zusammen.',
      body='PA6-CF ist sehr fest und steif, verträgt hohe Temperaturen und ist beständig gegen Öle und Kraftstoffe. Es muss trocken verarbeitet werden.',
      why='Eine variable Datei mit Breiten- und Gewichtsachse deckt Überschrift und Fließtext ab, also nur ein Preload. Die breiten Schnitte wirken wie geprägte Schilder.'),
 dict(id='B', name='Tannengrün', fh="'Space Grotesk', sans-serif", fhw=700, fhs='100%', fhl='-.02em', fb="'Source Sans 3', sans-serif",
      fonts='Space Grotesk und Source Sans 3', files=2, bytes=fs('space-grotesk.woff2') + fs('source-sans-3.woff2'),
      idea='Tannengrün trägt Hero und Footer, der Grund bleibt hell. Rot erscheint fast nur auf Knöpfen und fällt dadurch besonders auf. Ruhiger und naturnäher, die Zirbe steht im Vordergrund.',
      body='PA6-CF ist sehr fest und steif, verträgt hohe Temperaturen und ist beständig gegen Öle und Kraftstoffe. Es muss trocken verarbeitet werden.',
      why='Space Grotesk hat technische Details aus seiner Monospace-Herkunft, Source Sans 3 ist sehr gut lesbar. Zusammen die kleinsten Dateien.'),
 dict(id='C', name='Signalrot', fh="'Martian Mono', monospace", fhw=700, fhs='87.5%', fhl='-.03em', fb="'Atkinson Hyperlegible Next', sans-serif",
      fonts='Martian Mono und Atkinson Hyperlegible Next', files=2, bytes=fs('martian-mono.woff2') + fs('atkinson-hyperlegible-next.woff2'),
      idea='Heller Papiergrund wie ein Datenblatt, Rot als große, selbstbewusste Fläche in Hero und CTA-Band, Grün nur als Ergänzung. Am plakativsten, braucht aber starke Fotos, damit es nicht laut wirkt.',
      body='PA6-CF ist sehr fest und steif, verträgt hohe Temperaturen und ist beständig gegen Öle und Kraftstoffe. Es muss trocken verarbeitet werden.',
      why='Martian Mono erinnert an G-Code und Messprotokolle. Atkinson Hyperlegible Next wurde für Menschen mit Sehschwäche entwickelt und bleibt auch klein gut lesbar.'),
]
for d in DIRS:
    d['pal'] = P[d['id']]
    d['contrast'] = {m: contrast(P[d['id']][m]) for m in ('light', 'dark')}

PAGES = [
 dict(url='/', kw='3D Druck Augsburg', more='3D-Druck-Service Augsburg', title='3D-Druck-Service in Augsburg | Zirbelwerk', schema='ProfessionalService, WebSite', map='ja'),
 dict(url='/ersatzteile-nachbauen', kw='Ersatzteil nachbauen Augsburg', more='Kunststoffteil nachfertigen, Ersatzteil 3D drucken lassen', title='Ersatzteile nachbauen in Augsburg | Zirbelwerk', schema='Service, BreadcrumbList', map='ja'),
 dict(url='/3d-scan', kw='3D Scan Augsburg', more='Bauteil scannen lassen', title='3D-Scan von Bauteilen in Augsburg | Zirbelwerk', schema='Service, BreadcrumbList', map='ja'),
 dict(url='/cad-konstruktion', kw='CAD Konstruktion Augsburg', more='Teil konstruieren lassen', title='CAD-Konstruktion in Augsburg | Zirbelwerk', schema='Service, BreadcrumbList', map='ja'),
 dict(url='/funktionsteile-kleinserien', kw='Kleinserie 3D Druck', sug=True, more='Funktionsteile drucken lassen', title='Funktionsteile und Kleinserien in Augsburg | Zirbelwerk', schema='Service, BreadcrumbList', map='ja'),
 dict(url='/fuer-unternehmen', kw='Vorrichtungsbau 3D Druck', more='Betriebsmittel 3D Druck Augsburg', title='Vorrichtungsbau mit 3D-Druck in Augsburg | Zirbelwerk', schema='Service, BreadcrumbList', map='ja'),
 dict(url='/prototypen-mehrfarbdruck', add=True, kw='Prototyp 3D Druck Augsburg', sug=True, more='mehrfarbiger 3D-Druck, Multimaterialdruck', title='Prototypen und Mehrfarbdruck in Augsburg | Zirbelwerk', schema='Service, BreadcrumbList', map='ja'),
 dict(url='/materialien', kw='Filament Vergleich', more='PA6-CF Eigenschaften, ASA vs ABS', title='Filament-Vergleich: PLA bis PA6-CF | Zirbelwerk', schema='BreadcrumbList', map='ja'),
 dict(url='/ablauf-preise', kw='3D Druck Kosten', sug=True, more='Lieferzeit, Preisfaktoren', title='Ablauf und Preise für 3D-Druck in Augsburg | Zirbelwerk', schema='BreadcrumbList', map='ja'),
 dict(url='/ueber-mich', kw='', more='Name, Augsburg-Bezug', title='Über mich: Diyar Bozoglu aus Augsburg | Zirbelwerk', schema='Person, BreadcrumbList', map='ja'),
 dict(url='/anfrage', kw='', more='', title='3D-Druck anfragen in Augsburg | Zirbelwerk', schema='ContactPage, BreadcrumbList', map='ja'),
 dict(url='/anfrage/danke', add=True, kw='', more='', title='Anfrage angekommen | Zirbelwerk', schema='', map='nein, noindex'),
 dict(url='/faq', kw='', more='Fragen zu Machbarkeit, Kosten, Dauer', title='Häufige Fragen zum 3D-Druck in Augsburg | Zirbelwerk', schema='FAQPage, BreadcrumbList', map='ja'),
 dict(url='/referenzen', kw='', more='', title='Referenzen aus Augsburg | Zirbelwerk', schema='', map='nein, Flag aus'),
 dict(url='/impressum', kw='', more='', title='Impressum | Zirbelwerk', schema='', map='ja'),
 dict(url='/datenschutz', kw='', more='', title='Datenschutz | Zirbelwerk', schema='', map='ja'),
 dict(url='/404', kw='', more='', title='Seite nicht gefunden | Zirbelwerk', schema='', map='nein'),
]
for p in PAGES: assert len(p['title']) <= 60, p

src = open(os.path.join(HERE, 'concept.src.html'), encoding='utf-8').read()
data = json.dumps(dict(pages=PAGES, dirs=DIRS), ensure_ascii=False).replace('</', '<\\/')
html = src.replace('{{SYMBOLS}}', SYMBOLS).replace('{{SIG_ANIM}}', SIG_ANIM).replace('{{DATA}}', data)
os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(html)
print('geschrieben', os.path.join(OUT, 'index.html'), len(html), 'Bytes')
