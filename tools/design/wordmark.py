"""
Wortmarke als Pfade: schneidet Mona Sans mit Gewicht 640 aus der
Variablen Schrift und gibt die Umrisse als JSON aus (Schrifteinheiten, y nach oben).
Aufruf: python3 tools/design/wordmark.py Zirbelwerk
Wird von scripts/brand.mjs genutzt, damit die Logo-Dateien ohne Schrift auskommen.
"""
import json
import sys
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

FONT = Path(__file__).resolve().parents[2] / 'src/assets/fonts/zirbelwerk-sans.woff2'
TRACKING = -0.045  # wie .word im Logo: letter-spacing -.045em


def pair_kerning(font):
    """Einfache Paar-Unterschneidung aus GPOS (PairPos Format 1 und 2, nur XAdvance)."""
    kern = {}
    if 'GPOS' not in font:
        return kern
    gpos = font['GPOS'].table
    idx = set()
    for fr in gpos.FeatureList.FeatureRecord:
        if fr.FeatureTag == 'kern':
            idx.update(fr.Feature.LookupListIndex)
    for i in sorted(idx):
        lookup = gpos.LookupList.Lookup[i]
        subs = lookup.SubTable
        if lookup.LookupType == 9:
            subs = [s.ExtSubTable for s in subs]
        for st in subs:
            if getattr(st, 'LookupType', 2) != 2 and lookup.LookupType != 9:
                continue
            if st.Format == 1:
                for a, ps in zip(st.Coverage.glyphs, st.PairSet):
                    for rec in ps.PairValueRecord:
                        v = getattr(rec.Value1, 'XAdvance', 0) if rec.Value1 else 0
                        if v:
                            kern.setdefault((a, rec.SecondGlyph), v)
            elif st.Format == 2:
                c1 = st.ClassDef1.classDefs
                c2 = st.ClassDef2.classDefs
                for a in st.Coverage.glyphs:
                    row = st.Class1Record[c1.get(a, 0)]
                    kern.setdefault(('@row', a), row)
                kern.setdefault('@c2', []).append((st, c1, c2))
    return kern


def kern_value(kern, a, b):
    if (a, b) in kern:
        return kern[(a, b)]
    for st, c1, c2 in kern.get('@c2', []):
        if a in st.Coverage.glyphs:
            rec = st.Class1Record[c1.get(a, 0)].Class2Record[c2.get(b, 0)]
            v = getattr(rec.Value1, 'XAdvance', 0) if rec.Value1 else 0
            if v:
                return v
    return 0


def main(parts):
    font = TTFont(FONT)
    font = instantiateVariableFont(font, {a.axisTag: {'wght': 640}.get(a.axisTag, a.defaultValue) for a in font['fvar'].axes}, inplace=False)
    upm = font['head'].unitsPerEm
    cmap = font.getBestCmap()
    gs = font.getGlyphSet()
    hmtx = font['hmtx']
    kern = pair_kerning(font)
    track = TRACKING * upm
    out = []
    x = 0.0
    prev = None
    bounds = BoundsPen(gs)
    for part in parts:
        pen = SVGPathPen(gs)
        start = x
        for ch in part:
            g = cmap[ord(ch)]
            if prev:
                x += kern_value(kern, prev, g)
            gs[g].draw(TransformPen(pen, (1, 0, 0, 1, x, 0)))
            gs[g].draw(TransformPen(bounds, (1, 0, 0, 1, x, 0)))
            x += hmtx[g][0] + track
            prev = g
        out.append({'text': part, 'd': pen.getCommands(), 'x0': round(start, 1), 'x1': round(x - track, 1)})
    os2 = font['OS/2']
    print(json.dumps({
        'upm': upm,
        'capHeight': getattr(os2, 'sCapHeight', 0) or 700,
        'xHeight': getattr(os2, 'sxHeight', 0) or 500,
        'ascender': font['hhea'].ascent,
        'descender': font['hhea'].descent,
        'width': round(x - track, 1),
        'bbox': [round(v, 1) for v in bounds.bounds],
        'parts': out,
    }))


if __name__ == '__main__':
    main(sys.argv[1:] or ['Zirbelwerk'])
