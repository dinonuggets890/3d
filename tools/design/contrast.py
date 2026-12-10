"""WCAG-2.2-Kontrastprüfung für palettes.json. Aufruf: python3 contrast.py palettes.json"""
import json, sys
def lum(h):
    h = h.lstrip('#'); r, g, b = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
def cr(a, b):
    la, lb = lum(a), lum(b); hi, lo = max(la, lb), min(la, lb); return (hi + 0.05) / (lo + 0.05)
if __name__ == '__main__':
    sys.path.insert(0, __import__('os').path.dirname(__file__))
    from build_checks import CHECKS
    P = json.load(open(sys.argv[1])); bad = 0
    for name, p in P.items():
        for mode, t in p.items():
            for label, fg, bg, mn in CHECKS:
                v = cr(t[fg], t[bg])
                if v < mn: bad += 1; print(f'FAIL {name} {mode} {label}: {t[fg]} auf {t[bg]} = {v:.2f} < {mn}')
    print('alle Paare erfüllt' if not bad else f'{bad} Paare zu schwach'); sys.exit(1 if bad else 0)
